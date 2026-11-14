import { getSupabase, isSupabaseConfigured } from "../supabase";
export async function liveRpc(name: string, args: Record<string, unknown>) {
  if (!isSupabaseConfigured()) throw Error("Live service is not configured");
  const { data, error } = await getSupabase().rpc(name, args);
  if (error) throw Error(error.message);
  return data;
}
export async function readRooms() {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await getSupabase().from("rooms").select("*");
  if (error) throw Error(error.message);
  return data || [];
}
export async function readTournaments() {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await getSupabase()
    .from("tournaments")
    .select("*,tournament_entries(*)");
  if (error) throw Error(error.message);
  return data || [];
}
