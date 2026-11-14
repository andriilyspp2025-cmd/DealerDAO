import { cleanEnvValue } from "../../src/lib/server/walletConfig.ts";
import { postEndpoint } from "./lib/http.mjs";
import { createHmac, timingSafeEqual } from "node:crypto";
import { keccak256, stringToHex } from "viem";
import { adminClient, response, verifyTransfer } from "./lib/deposits.mjs";
export function validSignature(raw, headers, env) {
  const h = Object.fromEntries(
    Object.entries(headers || {}).map(([k, v]) => [k.toLowerCase(), v]),
  );
  let expected, provided;
  if (h["x-alchemy-signature"]) {
    if (!cleanEnvValue(env.ALCHEMY_WEBHOOK_SIGNING_KEY)) return false;
    expected = createHmac(
      "sha256",
      cleanEnvValue(env.ALCHEMY_WEBHOOK_SIGNING_KEY),
    )
      .update(raw)
      .digest("hex");
    provided = h["x-alchemy-signature"];
  } else if (h["x-signature"]) {
    if (!cleanEnvValue(env.MORALIS_WEBHOOK_SECRET)) return false;
    expected = keccak256(
      stringToHex(
        JSON.stringify(JSON.parse(raw)) +
          cleanEnvValue(env.MORALIS_WEBHOOK_SECRET),
      ),
    ).slice(2);
    provided = h["x-signature"];
  } else {
    if (!cleanEnvValue(env.ONRAMP_WEBHOOK_SECRET)) return false;
    expected = createHmac("sha256", cleanEnvValue(env.ONRAMP_WEBHOOK_SECRET))
      .update(raw)
      .digest("hex");
    provided = h["x-onramper-webhook-signature"] || h["x-webhook-signature"];
  }
  provided = (provided || "").replace(/^(sha256=|0x)/, "");
  return (
    /^[a-fA-F0-9]{64}$/.test(provided) &&
    timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(provided, "hex"))
  );
}
export function createWebhookHandler({
  env = process.env,
  clientFactory = adminClient,
  verify = verifyTransfer,
} = {}) {
  return postEndpoint(async (event) => {
    if (event.httpMethod !== "POST")
      return response(405, { error: "Method not allowed" });
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body || "", "base64").toString("utf8")
      : event.body || "";
    try {
      if (!validSignature(raw, event.headers, env))
        return response(401, { error: "Invalid signature" });
    } catch {
      return response(401, { error: "Invalid signature" });
    }
    try {
      const payload = JSON.parse(raw),
        data = payload.data || payload;
      const admin = clientFactory(env);
      const activities = payload.event?.activity ||
        payload.erc20Transfers || [data];
      for (const item of activities) {
        const txHash = item.txHash || item.transactionHash || item.hash;
        const transactionId = item.partnerContext || item.externalCustomerId;
        let wallet, transaction;
        if (transactionId) {
          if (
            !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(
              transactionId,
            )
          )
            throw new Error("Invalid checkout");
          if (
            !["completed", "paid", "settled"].includes(
              String(item.status).toLowerCase(),
            )
          )
            continue;
          const read = await admin
            .from("transactions")
            .select("*")
            .eq("id", transactionId)
            .single();
          transaction = read.data;
          if (
            read.error ||
            !transaction ||
            transaction.provider !== "onramper" ||
            transaction.type !== "deposit"
          )
            throw new Error("Unknown checkout");
          const result = await admin
            .from("wallets")
            .select("*")
            .eq("id", transaction.wallet_id)
            .single();
          wallet = result.data;
        } else {
          const recipient = item.toAddress || item.to;
          if (!/^0x[0-9a-fA-F]{40}$/.test(recipient || "") || !txHash) continue;
          const result = await admin
            .from("wallets")
            .select("*")
            .ilike("wallet_address", recipient)
            .maybeSingle();
          wallet = result.data;
          if (!wallet) continue;
        }
        if (!wallet?.is_hd_derived) throw new Error("HD wallet unavailable");
        const transfer = await verify(txHash, wallet.wallet_address, env);
        // Amount is ALWAYS derived from the chain, never outAmount or fiat totals.
        const args = {
          p_user_id: wallet.user_id,
          p_tx_hash: txHash,
          p_crypto_amount: transfer.amount,
          p_crypto_currency: transfer.currency,
          p_transaction_id: transaction?.id || null,
        };
        const result = await admin.rpc("settle_verified_deposit", args);
        if (result.error) throw result.error;
      }
      return response(200, { received: true });
    } catch {
      return response(503, { error: "Settlement pending; retry delivery" });
    }
  }, env);
}
export const handler = createWebhookHandler();
