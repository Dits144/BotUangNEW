import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const source = readFileSync(new URL("../app/api/bot/status/route.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function loadRoute(fetchMock) {
  const exports = {};
  const context = {
    exports,
    fetch: fetchMock,
    Request,
    Response,
    URL,
    AbortSignal,
    require(name) {
      if (name === "@/app/lib/constants") return { BOT_API_URL: "https://bot.example" };
      if (name === "@/app/lib/bot-server-config") return {
        getServerBotApiUrls: () => ["https://bot.example"],
        getServerBotToken: () => "test-token",
      };
      throw new Error(`Unexpected import: ${name}`);
    },
  };
  vm.runInNewContext(compiled, context, { filename: "status-route.js" });
  return exports.GET;
}

for (const status of ["connected", "disconnected"]) {
  test(`status route follows authenticated bot ${status} state`, async () => {
    let calls = 0;
    const GET = loadRoute(async (url, options) => {
      calls++;
      assert.equal(url, "https://bot.example/api/status?group_id=");
      assert.equal(options.cache, "no-store");
      assert.equal(options.headers.Authorization, "Bearer test-token");
      return Response.json({ status });
    });
    const response = await GET(new Request("https://dashboard.example/api/bot/status"));
    const data = await response.json();
    assert.equal(calls, 1);
    assert.equal(data.status, status);
    assert.equal(data.ok, status === "connected");
    assert.equal(data.message, status === "connected" ? "Bot Terhubung" : "Bot Tidak Terhubung");
  });
}

test("HTTP 200 with no connection state cannot impersonate a connected bot", async () => {
  const GET = loadRoute(async () => Response.json({ status: "healthy" }));
  const data = await (await GET(new Request("https://dashboard.example/api/bot/status"))).json();
  assert.equal(data.ok, false);
  assert.equal(data.status, "api_unreachable");
});

test("HTTP 401 does not claim that WhatsApp is disconnected", async () => {
  const GET = loadRoute(async () => Response.json({ error: "Unauthorized" }, { status: 401 }));
  const data = await (await GET(new Request("https://dashboard.example/api/bot/status"))).json();
  assert.equal(data.ok, false);
  assert.equal(data.status, "api_error");
});
