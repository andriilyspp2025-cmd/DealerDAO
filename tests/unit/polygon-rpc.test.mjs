import { test } from "node:test";
import assert from "node:assert/strict";
import { polygonRpcUrls } from "../../src/lib/server/walletConfig.ts";
import { rpcRequest } from "../../netlify/functions/lib/deposits.mjs";
import { withdrawalClients } from "../../netlify/functions/process-withdrawal.mjs";
import { MIN_WAGER_USDT, MIN_WITHDRAWAL_USDT } from "../../src/lib/limits.ts";
import { LIVE_ROOMS } from "../../src/constants/liveRooms.ts";

const publicUrls = [
  "https://polygon-bor-rpc.publicnode.com",
  "https://1rpc.io/matic",
  "https://polygon.drpc.org",
  "https://polygon-rpc.com",
];
const env = {
  POLYGON_RPC_URL: ' "https://dedicated.example/rpc?apiKey=private" ',
};
const urls = ["https://dedicated.example/rpc?apiKey=private", ...publicUrls];

test("RPC pool preserves configured priority, sanitizes and deduplicates canonical URLs", () => {
  assert.deepEqual(polygonRpcUrls(env), urls);
  assert.deepEqual(polygonRpcUrls({}), publicUrls);
  assert.deepEqual(
    polygonRpcUrls({
      POLYGON_RPC_URL: " 'https://POLYGON-BOR-RPC.PUBLICNODE.COM/\n' ",
    }),
    publicUrls,
  );
  for (const bad of ["not a URL", "file:///etc/passwd", '""'])
    assert.deepEqual(polygonRpcUrls({ POLYGON_RPC_URL: bad }), publicUrls);
  assert.deepEqual(
    polygonRpcUrls({ POLYGON_RPC_URL: "https://polygon.drpc.org/" }),
    [publicUrls[2], publicUrls[0], publicUrls[1], publicUrls[3]],
  );
});

test("deposit RPC advances through HTTP 429/5xx, network errors and timeouts in order", async () => {
  const original = globalThis.fetch,
    calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push(url);
      assert.ok(init.signal);
      assert.equal(JSON.parse(init.body).method, "eth_chainId");
      if (calls.length === 1) return new Response(null, { status: 429 });
      if (calls.length === 2) return new Response(null, { status: 503 });
      if (calls.length === 3) throw new TypeError("network unavailable");
      if (calls.length === 4) throw new DOMException("timeout", "TimeoutError");
      return Response.json({ jsonrpc: "2.0", id: 1, result: "0x89" });
    };
    assert.equal(await rpcRequest("eth_chainId", [], env), "0x89");
    assert.deepEqual(calls, urls);
  } finally {
    globalThis.fetch = original;
  }
});

test("deposit pool handles transient JSON-RPC/malformed responses but does not retry invalid params", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => {
      calls++;
      return calls === 1
        ? Response.json({ error: { code: -32005, message: "rate limited" } })
        : calls === 2
          ? new Response("bad json")
          : Response.json({ result: null });
    };
    assert.equal(
      await rpcRequest("eth_getTransactionReceipt", ["hash"], env),
      null,
    );
    assert.equal(calls, 3);
    calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return Response.json({
        error: { code: -32602, message: "do not reflect provider secrets" },
      });
    };
    await assert.rejects(rpcRequest("eth_invalid", [], env), {
      message: "Polygon RPC failed",
    });
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("exhausting deposit providers returns a fixed error without the dedicated RPC credential", async () => {
  const original = globalThis.fetch,
    calls = [];
  try {
    globalThis.fetch = async (url) => {
      calls.push(url);
      throw new Error("provider rejected apiKey=private");
    };
    await assert.rejects(rpcRequest("eth_chainId", [], env), {
      message: "Polygon RPC unavailable",
    });
    assert.deepEqual(calls, urls);
  } finally {
    globalThis.fetch = original;
  }
});

test("viem public and signing clients use the same ordered fallback pool and identical signed bytes", async () => {
  const original = globalThis.fetch,
    calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      const body = JSON.parse(init.body);
      calls.push({ url, body });
      if (String(url).startsWith("https://dedicated.example"))
        return new Response(null, { status: 503 });
      if (String(url).startsWith(publicUrls[0]))
        return new Response(null, { status: 429 });
      return Response.json({
        jsonrpc: "2.0",
        id: body.id,
        result: body.method === "eth_chainId" ? "0x89" : "0x" + "a".repeat(64),
      });
    };
    const { publicClient, walletClient } = withdrawalClients(env);
    assert.equal(await publicClient.getChainId(), 137);
    const raw = "0x01";
    assert.equal(
      await walletClient.sendRawTransaction({ serializedTransaction: raw }),
      "0x" + "a".repeat(64),
    );
    assert.deepEqual(
      calls.slice(0, 3).map((c) => new URL(c.url).href),
      urls.slice(0, 3).map((url) => new URL(url).href),
    );
    assert.deepEqual(
      calls.slice(3).map((c) => new URL(c.url).href),
      urls.slice(0, 3).map((url) => new URL(url).href),
    );
    assert.ok(calls.slice(3).every((c) => c.body.params[0] === raw));
  } finally {
    globalThis.fetch = original;
  }
});

test("viem provider exhaustion is bounded to one pool pass and exposes only a fixed availability error", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async () => {
      calls++;
      return new Response(null, { status: 500 });
    };
    await assert.rejects(withdrawalClients(env).publicClient.getChainId(), {
      message: "Polygon RPC unavailable",
    });
    assert.equal(calls, urls.length);
  } finally {
    globalThis.fetch = original;
  }
});

test("shared micro limits and all canonical frontend room definitions agree", () => {
  assert.equal(MIN_WAGER_USDT, 0.01);
  assert.equal(MIN_WITHDRAWAL_USDT, 0.05);
  assert.equal(LIVE_ROOMS.length, 6);
  assert.ok(LIVE_ROOMS.every((room) => room.minBet === 0.01));
});

test("scheduled reconciliation inherits the withdrawal RPC pool without exposing provider failures", async () => {
  const { handler } =
    await import("../../netlify/functions/reconcile-withdrawals.mjs");
  const original = globalThis.fetch,
    values = {
      SUPABASE_URL: "https://schedule.example",
      SUPABASE_SERVICE_ROLE_KEY: "schedule-test-key",
      POLYGON_RPC_URL: urls[0],
    },
    saved = {};
  for (const key of Object.keys(values)) {
    saved[key] = process.env[key];
    process.env[key] = values[key];
  }
  const calls = [];
  try {
    globalThis.fetch = async (input, init) => {
      const url =
        typeof input === "string" ? input : input.url || input.toString();
      calls.push(url);
      if (url.startsWith("https://schedule.example")) return Response.json([]);
      if (url.startsWith("https://dedicated.example"))
        return new Response(null, { status: 503 });
      const body = JSON.parse(init.body);
      return Response.json({ jsonrpc: "2.0", id: body.id, result: "0x89" });
    };
    const result = await handler();
    assert.equal(result.statusCode, 200, result.body);
    assert.equal(JSON.parse(result.body).checked, 0);
    assert.equal(new URL(calls[1]).hostname, new URL(publicUrls[0]).hostname);
  } finally {
    globalThis.fetch = original;
    for (const key of Object.keys(values)) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});

test('viem advances past network and timeout failures before using the next provider', async () => {
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push(url);
      if (calls.length === 1) throw new TypeError('network connection lost');
      if (calls.length === 2) throw new DOMException('timeout', 'TimeoutError');
      const request = JSON.parse(init.body);
      return Response.json({jsonrpc:'2.0',id:request.id,result:'0x89'});
    };
    assert.equal(await withdrawalClients(env).publicClient.getChainId(), 137);
    assert.deepEqual(calls.map(url => new URL(url).href), urls.slice(0,3).map(url => new URL(url).href));
  } finally { globalThis.fetch = original; }
});
