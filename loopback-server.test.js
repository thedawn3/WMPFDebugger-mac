const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const WebSocket = require("ws");
const { createLoopbackServer, MAX_CONNECTIONS } = require("./src/loopback-server.js");

async function start(t, allowDevTools) {
    const server = createLoopbackServer(0, allowDevTools);
    t.after(async () => {
        const closed = once(server, "close");
        for (const ws of server.clients) ws.terminate();
        server.close();
        await closed;
    });
    await once(server, "listening");
    assert.equal(server.address().address, "127.0.0.1");
    return `ws://127.0.0.1:${server.address().port}`;
}

async function connect(url, options) {
    const ws = new WebSocket(url, options);
    await once(ws, "open");
    return ws;
}

test("only the CDP listener accepts a DevTools Origin; both reject ordinary sites", async (t) => {
    const warn = t.mock.method(console, "warn");
    const debug = await start(t, false);
    const cdp = await start(t, true);
    await connect(debug);
    await connect(cdp, { origin: "devtools://devtools" });
    for (const url of [debug, cdp]) {
        await assert.rejects(connect(url, { origin: "https://example.test" }), /401/);
        await assert.rejects(connect(url, { headers: { Host: "example.test" } }), /401/);
    }
    await assert.rejects(connect(debug, { origin: "devtools://devtools" }), /401/);
    assert.ok(warn.mock.calls.some((call) => call.arguments.some((arg) =>
        String(arg).includes("Origin 不受信") && String(arg).includes("https://example.test")
    )));
});

test("listener rejects new connections at the connection limit", async (t) => {
    const warn = t.mock.method(console, "warn");
    const url = await start(t, false);
    for (let i = 0; i < MAX_CONNECTIONS; i++) await connect(url);
    await assert.rejects(connect(url), /401/);
    assert.ok(warn.mock.calls.some((call) => call.arguments.some((arg) =>
        String(arg).includes("连接数已达上限")
    )));
});
