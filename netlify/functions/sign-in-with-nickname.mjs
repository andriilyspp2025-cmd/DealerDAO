import { randomUUID } from "node:crypto";
import { adminClient } from "./lib/deposits.mjs";
import { postEndpoint, response } from "./lib/http.mjs";
import { createServerSupabaseClient } from "./lib/supabase-server.mjs";
import {
  cleanEnvValue,
  serverConfig,
} from "../../src/lib/server/walletConfig.ts";

/** Resolve privately and authenticate before returning any account information. */
export function createNicknameSignInHandler({
  env = process.env,
  clientFactory = adminClient,
  authFactory = createServerSupabaseClient,
} = {}) {
  return postEndpoint(async (event) => {
    let body;
    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return response(400, { error: "Invalid JSON" });
    }
    if (
      typeof body?.nickname !== "string" ||
      !/^\w{3,32}$/.test(body.nickname.trim()) ||
      typeof body.password !== "string" ||
      !body.password ||
      body.password.length > 1024
    )
      return response(401, { error: "Invalid login credentials" });
    try {
      const anonKey = (
        cleanEnvValue(env.PUBLIC_SUPABASE_ANON_KEY) ||
        cleanEnvValue(env.SUPABASE_ANON_KEY)
      ).replace(/\s/g, "");
      const authKey = anonKey || serverConfig(env).serviceKey;
      if (!authKey) throw Error("Missing authentication configuration");
      const admin = clientFactory(env);
      const { data: email, error } = await admin.rpc("resolve_nickname", {
        p_nickname: body.nickname.trim(),
      });
      if (error) throw error;
      const client = authFactory(serverConfig(env).supabaseUrl, authKey);
      // Unknown handles still go through Auth's password/rate-limit/CAPTCHA flow.
      const result = await client.auth.signInWithPassword({
        email: email || `unknown-${randomUUID()}@example.invalid`,
        password: body.password,
        options: {
          captchaToken:
            typeof body.captchaToken === "string"
              ? body.captchaToken
              : undefined,
        },
      });
      if (!email || result.error || !result.data?.session)
        return response(401, { error: "Invalid login credentials" });
      return response(200, { session: result.data.session });
    } catch {
      return response(503, {
        error: "Authentication is temporarily unavailable.",
      });
    }
  }, env);
}
export const handler = createNicknameSignInHandler();
