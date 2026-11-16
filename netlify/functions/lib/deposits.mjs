import { serverConfig } from "../../../src/lib/server/walletConfig.ts";
import { createServerSupabaseClient } from "./supabase-server.mjs";
export const TRANSFER =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
export const TOKENS = {
  "0xc2132d05d31c914a87c6611c10748aeb04b58e8f": "USDT",
  "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359": "USDC",
};
export { response } from "./http.mjs";
export function adminClient(env) {
  const { supabaseUrl, serviceKey } = serverConfig(env);
  if (!serviceKey || !supabaseUrl)
    throw new Error("Deposit service unavailable");
  return createServerSupabaseClient(supabaseUrl, serviceKey);
}
export async function rpcRequest(method, params, env) {
  for (const url of serverConfig(env).polygonRpcUrls) {
    let body;
    try {
      const result = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!result.ok) {
        await result.body?.cancel();
        continue;
      }
      body = await result.json();
    } catch {
      continue;
    } // Timeout, network failure, or malformed provider response.
    if (body?.error) {
      // Invalid caller arguments cannot be fixed by querying another provider.
      if ([-32600, -32602].includes(body.error.code))
        throw new Error("Polygon RPC failed");
      continue;
    }
    if (body && Object.hasOwn(body, "result")) return body.result;
  }
  throw new Error("Polygon RPC unavailable");
}
export async function verifyTransfer(txHash, recipient, env, rpc = rpcRequest) {
  if (
    !/^0x[0-9a-fA-F]{64}$/.test(txHash || "") ||
    !/^0x[0-9a-fA-F]{40}$/.test(recipient || "")
  )
    throw new Error("Invalid transaction hash or recipient");
  if (BigInt(await rpc("eth_chainId", [], env)) !== 137n)
    throw new Error("Polygon Mainnet required");
  const receipt = await rpc("eth_getTransactionReceipt", [txHash], env);
  if (
    !receipt ||
    !/^0x[0-9a-fA-F]{64}$/.test(receipt.blockHash || "") ||
    !/^0x[0-9a-fA-F]+$/.test(receipt.blockNumber || "") ||
    receipt.status !== "0x1" ||
    receipt.transactionHash?.toLowerCase() !== txHash.toLowerCase()
  )
    throw new Error("Transaction not confirmed successfully");
  const block = await rpc(
    "eth_getBlockByNumber",
    [receipt.blockNumber, false],
    env,
  );
  const latest = BigInt(await rpc("eth_blockNumber", [], env));
  if (
    !block ||
    block.hash?.toLowerCase() !== receipt.blockHash?.toLowerCase() ||
    latest - BigInt(receipt.blockNumber) + 1n < 12n
  )
    throw new Error("Waiting for 12 Polygon confirmations");
  let amount = 0n;
  let currency;
  for (const log of receipt.logs || []) {
    const token = TOKENS[log.address?.toLowerCase()];
    if (
      !token ||
      log.removed ||
      log.topics?.length !== 3 ||
      log.topics[0]?.toLowerCase() !== TRANSFER ||
      !/^0x0{24}[0-9a-fA-F]{40}$/.test(log.topics[2]) ||
      log.topics[2].slice(-40).toLowerCase() !==
        recipient.slice(2).toLowerCase()
    )
      continue;
    if (!/^0x[0-9a-fA-F]{64}$/.test(log.data))
      throw new Error("Invalid transfer value");
    if (currency && currency !== token)
      throw new Error("Mixed-token transaction requires review");
    currency = token;
    amount += BigInt(log.data);
  }
  if (amount < 10000n)
    throw new Error(
      "No supported transfer of at least 0.01 found for your wallet",
    );
  return {
    amount: `${amount / 1000000n}.${(amount % 1000000n).toString().padStart(6, "0")}`,
    currency,
  };
}
