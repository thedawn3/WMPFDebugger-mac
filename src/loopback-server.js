const { WebSocketServer } = require("ws");

const MAX_CONNECTIONS = 8;
const DEVTOOLS_ORIGINS = new Set(["devtools://devtools", "chrome-devtools://devtools"]);

function createLoopbackServer(port, allowDevTools = false) {
    const server = new WebSocketServer({
        host: "127.0.0.1",
        port,
        verifyClient({ origin, req }) {
            const address = server.address();
            const host = req.headers.host?.toLowerCase();
            let reason = null;
            if (address == null || req.socket.remoteAddress !== "127.0.0.1") reason = "非回环来源";
            else if (host !== `127.0.0.1:${address.port}` && host !== `localhost:${address.port}`) reason = "Host 不受信";
            else if (origin !== undefined && !(allowDevTools && DEVTOOLS_ORIGINS.has(origin))) reason = "Origin 不受信";
            else if (server.clients.size >= MAX_CONNECTIONS) reason = "连接数已达上限";
            // 真实客户端可能带有预期外的 Origin 或 Host，记录具体拒绝原因便于现场排查。
            if (reason) console.warn(`[server] 拒绝端口 ${address?.port ?? port} 的握手：${reason}（remote=${req.socket.remoteAddress} host=${host ?? "-"} origin=${origin ?? "-"}）`);
            return reason === null;
        },
    });
    return server;
}

module.exports = { createLoopbackServer, MAX_CONNECTIONS };
