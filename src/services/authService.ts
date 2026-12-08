import type { AuthChangeEvent, Session, User as SupabaseUser } from "@supabase/supabase-js";
import type { User } from "../lib";
import { requireSupabase } from "../lib/supabaseClient";

const toAppUser = (user: SupabaseUser): User => ({
  id: user.id,
  name: user.user_metadata.display_name || user.email?.split("@")[0] || "Pengguna",
  email: user.email ?? "",
});

type AuthResult = { user?: User; error?: string; message?: string };

export async function register(name: string, email: string, password: string): Promise<AuthResult> {
  const client = requireSupabase();
  if (!name.trim()) return { error: "Nama wajib diisi." };
  if (password.length < 6) return { error: "Password minimal 6 karakter." };
  const { data, error } = await client.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin },
  });
  if (error) return { error: error.message };
  if (!data.session || !data.user) {
    return { message: "Akun dibuat. Verifikasi email terlebih dahulu, lalu login." };
  }
  return { user: toAppUser(data.user) };
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await requireSupabase().auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  return error ? { error: error.message } : { user: toAppUser(data.user) };
}

export async function logout() {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession() {
  const { data, error } = await requireSupabase().auth.getSession();
  if (error) throw error;
  return data.session?.user ? toAppUser(data.session.user) : null;
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
) {
  const { data } = requireSupabase().auth.onAuthStateChange(callback);
  return () => data.subscription.unsubscribe();
}

export { toAppUser };
