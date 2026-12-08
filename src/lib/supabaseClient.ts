import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && publishableKey);
export const supabase = url && publishableKey ? createClient(url, publishableKey) : null;

export type SupabaseConnectionStatus =
  | "checking"
  | "connected"
  | "not-configured"
  | "setup-required"
  | "unavailable";

export async function checkSupabaseConnection(): Promise<SupabaseConnectionStatus> {
  if (!supabase) return "not-configured";
  const { error } = await supabase.from("profiles").select("id").limit(1);
  if (!error) return "connected";
  if (["42P01", "42501", "PGRST205"].includes(error.code ?? "")) return "setup-required";
  return "unavailable";
}

export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return supabase;
}
