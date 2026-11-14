import {
  cleanEnvValue,
  serverConfig,
} from "../../../src/lib/server/walletConfig.ts";

/** Never reflect transport errors containing configured secrets or bearer tokens. */
export function redactError(error, env = {}, event = {}, extra = []) {
  let message =
    typeof error?.message === "string"
      ? error.message
      : typeof error === "string"
        ? error
        : "Service unavailable";
  const authorization =
    event.headers?.authorization || event.headers?.Authorization || "";
  const secrets = [
    ...Object.values(serverConfig(env)),
    ...Object.entries(env)
      .filter(([key]) => /KEY|SECRET|TOKEN|MNEMONIC|RPC_URL/i.test(key))
      .flatMap(([, value]) => [value, cleanEnvValue(value)]),
    authorization,
    authorization.replace(/^Bearer\s+/i, ""),
    ...extra,
  ]
    .filter((value) => typeof value === "string" && value.length > 3)
    .sort((a, b) => b.length - a.length);
  for (const secret of secrets)
    message = message.split(secret).join("[REDACTED]");
  return message
    .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[REDACTED]")
    .replace(/\b(?:0x)?[a-fA-F0-9]{64}\b/g, "[REDACTED KEY/HASH]")
    .replace(/https?:\/\/[^\s"<>]+/g, "[REDACTED URL]")
    .slice(0, 500);
}
export const response = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
    Allow: "POST, OPTIONS",
  },
  body: JSON.stringify(
    body.error ? { ...body, reason: body.reason || body.error } : body,
  ),
});

/** Same-origin browser API; signed provider webhooks without Origin are accepted. */
export function postEndpoint(run, env = process.env) {
  return async (event = {}) => {
    const origin = event.headers?.origin || event.headers?.Origin;
    const host = event.headers?.host || event.headers?.Host;
    const allowed = [env.URL, env.DEPLOY_URL, env.DEPLOY_PRIME_URL]
      .map(cleanEnvValue)
      .filter(Boolean);
    if (host) {
      allowed.push(`https://${host}`);
      if (/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host))
        allowed.push(`http://${host}`);
    }
    if (origin && !allowed.includes(origin))
      return response(403, { error: "Origin not allowed" });
    if (event.httpMethod === "OPTIONS")
      return {
        ...response(204, {}),
        body: "",
        headers: {
          ...response(204, {}).headers,
          ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
        },
      };
    if (event.httpMethod !== "POST")
      return response(405, { error: "Method not allowed" });
    try {
      const result = await run(event);
      const body = JSON.parse(result.body);
      for (const field of ["error", "reason"])
        if (body[field]) body[field] = redactError(body[field], env, event);
      return {
        ...result,
        headers: {
          ...response(result.statusCode, {}).headers,
          ...result.headers,
        },
        body: JSON.stringify(body),
      };
    } catch {
      return response(503, {
        status: "unavailable",
        error: "Service unavailable; please retry later.",
      });
    }
  };
}
