import { postEndpoint, response, redactError } from "./lib/http.mjs";
import { createServerSupabaseClient } from "./lib/supabase-server.mjs";
import {
  serverConfig,
  resolveWalletMnemonic,
} from "../../src/lib/server/walletConfig.ts";
import { deriveWalletAddresses } from "../../src/lib/server/hdWallet.ts";

// Dependency injection keeps authentication and secret handling testable offline.
export function createProvisionWalletHandler({
  env = process.env,
  clientFactory = createServerSupabaseClient,
} = {}) {
  return postEndpoint(async (event) => {
    const { serviceKey: key, master, supabaseUrl: url } = serverConfig(env);
    let mnemonic = "";
    const reasonFor = (error) => redactError(error, env, event, [mnemonic]);
    const respond = response;
    if (event.httpMethod !== "POST")
      return respond(405, { status: "error", error: "Method not allowed" });
    const authorization =
      event.headers?.authorization ?? event.headers?.Authorization ?? "";
    const token = /^Bearer (\S+)$/i.exec(authorization)?.[1];
    if (!token)
      return respond(401, {
        status: "error",
        error: "Authentication required",
      });
    if (!url || !key)
      return respond(503, {
        status: "unavailable",
        reason: !url
          ? "Missing SUPABASE_URL or PUBLIC_SUPABASE_URL"
          : "Missing SUPABASE_SERVICE_ROLE_KEY",
        wallet: null,
      });
    try {
      const admin = clientFactory(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { data: auth, error: authError } = await admin.auth.getUser(token);
      if (authError || !auth?.user)
        return respond(401, {
          status: "error",
          error: "Invalid session",
          reason: authError?.message || "Invalid session",
        });
      // Use only the verified token's user ID, never a request-body user ID.
      const userId = auth.user.id;
      const { error: ensureError } = await admin.rpc("ensure_user_wallet", {
        p_user_id: userId,
      });
      if (ensureError) throw ensureError;
      const { data: wallet, error: readError } = await admin
        .from("wallets")
        .select("*")
        .eq("user_id", userId)
        .single();
      if (readError) throw readError;
      if (!wallet)
        throw new Error("Wallet read failed: no wallet row returned");
      mnemonic = resolveWalletMnemonic(master, key);
      const addresses = deriveWalletAddresses(
        mnemonic,
        wallet.derivation_index,
      );
      // Validate even established wallets against the configured master; never re-key.
      const { error: houseError } = await admin.rpc("upgrade_house_to_hd", {
        p_wallet_address: addresses.house_wallet_address,
      });
      if (houseError) throw houseError;
      const { data: upgraded, error: upgradeError } = await admin.rpc(
        "upgrade_wallet_to_hd",
        {
          p_user_id: userId,
          p_wallet_address: addresses.wallet_address,
          p_loss_wallet_address: addresses.loss_wallet_address,
        },
      );
      const updatedWallet = Array.isArray(upgraded) ? upgraded[0] : upgraded;
      if (upgradeError) throw upgradeError;
      if (
        !updatedWallet ||
        updatedWallet.user_id !== userId ||
        !updatedWallet.is_hd_derived
      )
        throw new Error("Wallet upgrade failed");
      return respond(200, { status: "ready", wallet: updatedWallet });
    } catch (error) {
      return respond(503, {
        status: "unavailable",
        reason: reasonFor(error),
        wallet: null,
      });
    }
  }, env);
}
export const handler = createProvisionWalletHandler();
