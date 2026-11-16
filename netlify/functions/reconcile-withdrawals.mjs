import { response } from "./lib/http.mjs";
import { createServerSupabaseClient } from "./lib/supabase-server.mjs";
import { serverConfig } from "../../src/lib/server/walletConfig.ts";
import {
  withdrawalClients,
  settleSignedWithdrawal,
} from "./process-withdrawal.mjs";
export const config = { schedule: "*/5 * * * *" };
export async function handler() {
  try {
    const { supabaseUrl, serviceKey } = serverConfig(process.env);
    if (!supabaseUrl || !serviceKey)
      throw new Error("Missing service configuration");
    const admin = createServerSupabaseClient(supabaseUrl, serviceKey);
    // Reuse the same ordered failover pool as interactive withdrawals.
    const { publicClient, walletClient } = withdrawalClients(process.env);
    if ((await publicClient.getChainId()) !== 137)
      throw new Error("Polygon Mainnet required");
    const { data, error } = await admin
      .from("withdrawal_jobs")
      .select(
        "*,transactions!inner(id,created_at,destination_address,crypto_amount,status)",
      )
      .eq("transactions.status", "processing")
      .order("last_checked_at", { ascending: true, nullsFirst: true })
      .limit(25);
    if (error) throw new Error("Withdrawal queue unavailable");
    for (const record of data || []) {
      try {
        const item = record.transactions;
        await admin
          .from("withdrawal_jobs")
          .update({ last_checked_at: new Date().toISOString() })
          .eq("transaction_id", item.id);
        if (record.signed_transaction)
          await settleSignedWithdrawal(
            admin,
            publicClient,
            walletClient,
            {
              transaction_id: item.id,
              amount: item.crypto_amount,
              destination_address: item.destination_address,
            },
            record,
          );
        else if (
          Date.parse(item.created_at) < Date.now() - 180000 &&
          (!record.lease_until || Date.parse(record.lease_until) < Date.now())
        )
          await admin.rpc("fail_withdrawal_transaction", {
            p_transaction_id: item.id,
            p_reason: "Unsigned reservation expired; retry withdrawal",
          });
      } catch {
        /* Leave durable signed state for the next scheduled reconciliation. */
      }
    }
    return response(200, { checked: data?.length || 0 });
  } catch {
    return response(503, { error: "Withdrawal reconciliation unavailable" });
  }
}
