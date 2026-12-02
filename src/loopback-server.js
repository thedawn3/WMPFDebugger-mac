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
            return address != null &&
                req.socket.remoteAddress === "127.0.0.1" &&
                (host === `127.0.0.1:${address.port}` || host === `localhost:${address.port}`) &&
                (origin === undefined || (allowDevTools && DEVTOOLS_ORIGINS.has(origin))) &&
                server.clients.size < MAX_CONNECTIONS;
        },
    });
    return server;
}

module.exports = { createLoopbackServer, MAX_CONNECTIONS };
