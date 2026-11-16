import { redactError } from "./http.mjs";

/** Keep PostgREST's operational context without copying request arguments. */
export async function withdrawalRpc(admin, name, args) {
  const { data, error } = await admin.rpc(name, args);
  if (error)
    throw Object.assign(
      new Error(error.message || `Database RPC ${name} failed`),
      {
        rpcOperation: name,
        code: error.code,
        details: error.details,
      },
    );
  return data;
}

export function withdrawalFailureReason(error, env, event, secrets = []) {
  let message =
    error?.shortMessage ||
    error?.message ||
    (typeof error === "string"
      ? error
      : "Withdrawal failed without an operational error message.");
  const causes = [];
  for (
    let cause = error;
    cause && !causes.includes(cause) && causes.length < 10;
    cause = cause.cause
  )
    causes.push(cause);
  if (message === "Polygon RPC unavailable") {
    if (
      causes.some(
        (c) =>
          c.name === "TimeoutError" ||
          ["ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT"].includes(c.code),
      )
    ) {
      message =
        "Polygon RPC timeout: all configured endpoints failed. Check the configured RPC providers and retry the same request.";
    } else {
      const status = causes.find((c) => Number.isInteger(c.status))?.status;
      message = `Polygon RPC unavailable${status ? ` (HTTP ${status})` : ""}: all configured endpoints failed. Check provider access, rate limits and connectivity.`;
    }
  } else if (
    ["PGRST202", "PGRST205", "42883", "42P01"].includes(error?.code) ||
    /could not find.*function|function .*does not exist/i.test(message)
  ) {
    message = `Withdrawal database schema/signature unavailable${error?.rpcOperation ? ` (${error.rpcOperation})` : ""}. Apply pending migrations through 0011 and reload the PostgREST schema cache. ${message}`;
  } else if (
    error?.rpcOperation === "prepare_withdrawal_transaction" &&
    /invalid withdrawal amount or destination/i.test(message)
  ) {
    message = `Database rejected the withdrawal amount/destination. The API minimum is 0.05 USDT; verify migration 0011 is applied. ${message}`;
  } else if (
    error?.shortMessage &&
    typeof error.details === "string" &&
    error.details
  ) {
    message += ` ${error.details}`;
  }
  if (
    error?.rpcOperation &&
    !String(message).includes(error.rpcOperation) &&
    ![
      "Insufficient playable balance",
      "Daily KYC withdrawal limit exceeded",
      "Request ID already used",
      "Deposit wallet setup is incomplete",
      "Use an external Polygon address for withdrawals",
    ].includes(message)
  )
    message = `Database RPC ${error.rpcOperation}: ${message}`;
  if (
    error?.code &&
    error.code !== "P0001" &&
    !String(message).includes(String(error.code))
  )
    message = `[${error.code}] ${message}`;
  // Provider diagnostics can embed a full serialized signed transaction.
  message = String(message).replace(
    /\b0x[0-9a-fA-F]{128,}\b/g,
    "[REDACTED SIGNED DATA]",
  );
  return redactError(message, env, event, secrets);
}
