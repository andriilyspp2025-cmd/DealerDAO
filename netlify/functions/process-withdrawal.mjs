import { MIN_WITHDRAWAL_USDT } from "../../src/lib/limits.ts";
import { postEndpoint } from "./lib/http.mjs";
import {
  withdrawalRpc,
  withdrawalFailureReason,
} from "./lib/withdrawal-errors.mjs";
import { randomUUID } from "node:crypto";
import {
  createPublicClient,
  createWalletClient,
  http,
  fallback,
  isAddress,
  parseUnits,
  encodeFunctionData,
  keccak256,
  parseAbi,
} from "viem";
import { polygon } from "viem/chains";
import { createServerSupabaseClient } from "./lib/supabase-server.mjs";
import {
  serverConfig,
  resolveWalletMnemonic,
} from "../../src/lib/server/walletConfig.ts";
import { deriveVaultAccount } from "../../src/lib/server/hdWallet.ts";
import { response, TRANSFER } from "./lib/deposits.mjs";
const USDT = "0xc2132D05D31c914a87C6611C10748AEb04B58e8F";
const abi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address,uint256) returns (bool)",
]);
export function withdrawalClients(env) {
  const pool = fallback(
    serverConfig(env).polygonRpcUrls.map((url) =>
      http(url, {
        timeout: 10_000,
        retryCount: 0,
      }),
    ),
    { retryCount: 0, rank: false },
  );
  const transport = (options) => {
    const configured = pool(options);
    return {
      ...configured,
      request: async (request, requestOptions) => {
        try {
          return await configured.request(request, requestOptions);
        } catch (error) {
          const unavailable = (cause) =>
            ["HttpRequestError", "TimeoutError", "SocketClosedError"].includes(
              cause?.name,
            );
          if (unavailable(error) || error?.walk?.(unavailable))
            throw new Error("Polygon RPC unavailable", { cause: error });
          throw error;
        }
      },
    };
  };
  return {
    publicClient: createPublicClient({ chain: polygon, transport }),
    walletClient: createWalletClient({ chain: polygon, transport }),
  };
}

export async function settleSignedWithdrawal(
  admin,
  publicClient,
  walletClient,
  job,
  record,
) {
  const rpc = (name, args) => withdrawalRpc(admin, name, args);
  let broadcastError;
  try {
    await walletClient.sendRawTransaction({
      serializedTransaction: record.signed_transaction,
    });
  } catch (error) {
    broadcastError = error;
    /* It may already be accepted. Reconcile by the pre-recorded hash. */
  }
  let receipt;
  try {
    receipt = await publicClient.getTransactionReceipt({
      hash: record.tx_hash,
    });
  } catch (error) {
    return {
      status: "processing",
      diagnostic:
        error?.name === "TransactionReceiptNotFoundError"
          ? broadcastError
          : error,
    };
  }
  if (receipt.transactionHash?.toLowerCase() !== record.tx_hash.toLowerCase())
    return { status: "processing" };
  const latest = await publicClient.getBlockNumber();
  if (latest - receipt.blockNumber + 1n < 12n) return { status: "processing" };
  const canonical = await publicClient.getBlock({
    blockNumber: receipt.blockNumber,
  });
  if (canonical.hash !== receipt.blockHash) return { status: "processing" };
  if (receipt.status === "reverted") {
    await rpc("fail_withdrawal_transaction", {
      p_transaction_id: job.transaction_id,
      p_reason: "Confirmed on-chain revert",
      p_confirmed_revert: true,
    });
    return { status: "failed", error: "Transaction reverted; USDT refunded." };
  }
  if (
    receipt.status !== "success" ||
    receipt.transactionHash?.toLowerCase() !== record.tx_hash.toLowerCase()
  )
    return { status: "processing" };
  const amount = parseUnits(String(job.amount), 6);
  const matches = (receipt.logs || []).some(
    (log) =>
      log.address.toLowerCase() === USDT.toLowerCase() &&
      log.topics?.[0] === TRANSFER &&
      log.topics?.[2]?.slice(-40).toLowerCase() ===
        job.destination_address.slice(2).toLowerCase() &&
      BigInt(log.data) === amount,
  );
  if (!matches) return { status: "processing" }; // Confirmed success without the expected payout requires review.
  await rpc("finalize_withdrawal_transaction", {
    p_transaction_id: job.transaction_id,
    p_tx_hash: record.tx_hash,
  });
  return { status: "completed" };
}

export function createWithdrawalHandler({
  env = process.env,
  clientFactory = createServerSupabaseClient,
  chainFactory = withdrawalClients,
} = {}) {
  return postEndpoint(async (event) => {
    if (event.httpMethod !== "POST")
      return response(405, { error: "Method not allowed" });
    const token = /^Bearer (\S+)$/i.exec(
      event.headers?.authorization || event.headers?.Authorization || "",
    )?.[1];
    if (!token) return response(401, { error: "Authentication required" });
    let admin,
      job,
      lease,
      derivedMnemonic = "",
      signed = false;
    const rpc = (name, args) => withdrawalRpc(admin, name, args);
    const reasonFor = (error) =>
      withdrawalFailureReason(error, env, event, [derivedMnemonic]);
    const pending = (reason = "") =>
      response(202, {
        status: "processing",
        transactionId: job?.transaction_id,
        txHash: job?.tx_hash,
        ...(reason ? { reason } : {}),
        message: `${reason ? reason + " " : ""}Withdrawal reserved. Retry this request to check settlement; do not create a new request.`,
      });
    try {
      const { serviceKey: key, supabaseUrl } = serverConfig(env);
      if (!key || !supabaseUrl)
        throw new Error("Service configuration unavailable");
      admin = clientFactory(supabaseUrl, key);
      const { data: auth, error } = await admin.auth.getUser(token);
      if (error || !auth?.user)
        return response(401, { error: "Invalid session" });
      let body;
      try {
        body = JSON.parse(event.body || "{}");
      } catch {
        return response(400, { error: "Invalid JSON" });
      }
      if (body?.action === "limits")
        return response(200, {
          ...(await rpc("withdrawal_limits", { p_user_id: auth.user.id })),
          offrampEnabled: env.PUBLIC_ONRAMP_OFFRAMP_ENABLED === "true",
        });
      body.requestId ||= randomUUID();
      if (
        !isAddress(body.destinationAddress || "", { strict: true }) ||
        /^0x0{40}$/i.test(body.destinationAddress) ||
        typeof body.amount !== "number" ||
        !Number.isFinite(body.amount) ||
        body.amount < MIN_WITHDRAWAL_USDT ||
        Math.abs(body.amount * 100 - Math.round(body.amount * 100)) > 1e-7 ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(
          body.requestId || "",
        )
      )
        return response(400, {
          error:
            "Provide a valid Polygon address, amount of at least 0.05 USDT (two decimals), and requestId",
        });
      job = await rpc("prepare_withdrawal_transaction", {
        p_user_id: auth.user.id,
        p_destination_address: body.destinationAddress,
        p_amount: body.amount,
        p_request_id: body.requestId,
      });
      if (job.status === "completed")
        return response(200, {
          status: "completed",
          transactionId: job.transaction_id,
          txHash: job.tx_hash,
        });
      if (job.status === "failed")
        return response(409, {
          status: "failed",
          error: "Withdrawal failed and was refunded. Start a new request.",
          transactionId: job.transaction_id,
        });
      const { publicClient, walletClient } = chainFactory(env);
      if ((await publicClient.getChainId()) !== 137)
        throw new Error("Polygon Mainnet required");
      const read = await admin
        .from("withdrawal_jobs")
        .select("*")
        .eq("transaction_id", job.transaction_id)
        .single();
      if (read.error)
        throw Object.assign(
          new Error(`Cannot read withdrawal job: ${read.error.message}`),
          { code: read.error.code },
        );
      let record = read.data;
      signed = !!record?.signed_transaction;
      if (!signed) {
        derivedMnemonic = resolveWalletMnemonic(
          env.WALLET_MASTER_MNEMONIC,
          key,
        );
        const active = deriveVaultAccount(
          derivedMnemonic,
          "active",
          job.derivation_index,
        );
        if (active.address.toLowerCase() !== job.wallet_address.toLowerCase())
          throw new Error("Vault configuration mismatch");
        const house = deriveVaultAccount(derivedMnemonic, "house", 0);
        const houseRead = await admin
          .from("house_treasury")
          .select("wallet_address,is_hd_derived")
          .eq("id", 1)
          .single();
        const amount = parseUnits(body.amount.toFixed(2), 6);
        let account, sourceActive, gas;
        const signerFailures = [];
        for (const candidate of [active, house]) {
          const label =
            candidate === active ? "Active signer" : "Treasury signer";
          if (candidate === house && houseRead.error)
            throw Object.assign(
              new Error(
                `Cannot read fallback signer configuration: ${houseRead.error.message}`,
              ),
              { code: houseRead.error.code },
            );
          if (
            candidate === house &&
            (!houseRead.data?.is_hd_derived ||
              houseRead.data.wallet_address.toLowerCase() !==
                house.address.toLowerCase())
          ) {
            signerFailures.push(
              `${label}: HD custody configuration is missing or mismatched.`,
            );
            continue;
          }
          const [polBalance, usdtBalance] = await Promise.all([
            publicClient.getBalance({ address: candidate.address }),
            publicClient.readContract({
              address: USDT,
              abi,
              functionName: "balanceOf",
              args: [candidate.address],
            }),
          ]);
          if (polBalance === 0n)
            signerFailures.push(
              `${label}: insufficient on-chain POL gas; fund the signer with POL.`,
            );
          if (usdtBalance < amount)
            signerFailures.push(
              `${label}: insufficient on-chain USDT for ${body.amount.toFixed(2)} USDT.`,
            );
          if (polBalance === 0n || usdtBalance < amount) continue;
          const data = encodeFunctionData({
            abi,
            functionName: "transfer",
            args: [body.destinationAddress, amount],
          });
          const gasLimit = await publicClient.estimateGas({
            account: candidate.address,
            to: USDT,
            data,
          });
          const gasPrice = await publicClient.getGasPrice();
          if (
            (await publicClient.getBalance({ address: candidate.address })) <
            gasLimit * gasPrice * 2n
          ) {
            signerFailures.push(
              `${label}: insufficient on-chain POL gas for the estimated network fee.`,
            );
            continue;
          }
          account = candidate;
          sourceActive = candidate === active;
          gas = (gasLimit * 12n) / 10n;
          break;
        }
        if (!account) throw new Error(signerFailures.join(" "));
        lease = randomUUID();
        record = await rpc("claim_withdrawal", {
          p_transaction_id: job.transaction_id,
          p_signer_address: account.address.toLowerCase(),
          p_source_active: sourceActive,
          p_lease: lease,
        });
        signed = !!record.signed_transaction;
        if (!signed) {
          const transaction = await walletClient.prepareTransactionRequest({
            account,
            to: USDT,
            data: encodeFunctionData({
              abi,
              functionName: "transfer",
              args: [body.destinationAddress, amount],
            }),
            gas,
            nonce: await publicClient.getTransactionCount({
              address: account.address,
              blockTag: "pending",
            }),
          });
          const raw = await account.signTransaction(transaction);
          const hash = keccak256(raw);
          // A timeout here is ambiguous: preserve the reservation, never refund.
          signed = true;
          await rpc("save_signed_withdrawal", {
            p_transaction_id: job.transaction_id,
            p_lease: lease,
            p_raw: raw,
            p_hash: hash,
          });
          record = { signed_transaction: raw, tx_hash: hash };
        }
      }
      job.tx_hash = record.tx_hash;
      const outcome = await settleSignedWithdrawal(
        admin,
        publicClient,
        walletClient,
        job,
        record,
      );
      if (outcome.status === "processing")
        return pending(outcome.diagnostic ? reasonFor(outcome.diagnostic) : "");
      if (outcome.status === "failed")
        return response(409, { ...outcome, transactionId: job.transaction_id });
      const wallet = await admin
        .from("wallets")
        .select("balance_usdt")
        .eq("user_id", auth.user.id)
        .single();
      return response(200, {
        status: "completed",
        txHash: record.tx_hash,
        transactionId: job.transaction_id,
        newBalance: wallet.data?.balance_usdt,
      });
    } catch (error) {
      const reason = reasonFor(error);
      if (job && signed) return pending(reason);
      if (job) {
        try {
          await rpc("fail_withdrawal_transaction", {
            p_transaction_id: job.transaction_id,
            p_reason: reason,
            p_lease: lease || null,
          });
        } catch (refundError) {
          return pending(
            `Refund could not be confirmed. ${reason} Refund operation: ${reasonFor(refundError)}`,
          );
        }
      }
      return response(409, {
        status: "failed",
        error: reason,
        transactionId: job?.transaction_id,
      });
    }
  }, env);
}
export const handler = createWithdrawalHandler();
