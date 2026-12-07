import { uid } from "../utils/common";
import type { User } from "../lib";

export const USERS = "taskly.users";

export const SESSION = "taskly.session";

export const getUsers = (): User[] => {
  try { return JSON.parse(localStorage.getItem(USERS) ?? "[]"); } catch { return []; }
};

async function hash(pw: string, email: string) {
  const data = new TextEncoder().encode(`taskly:${email}:${pw}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function registerUser(name: string, email: string, pw: string): Promise<{ user?: User; error?: string }> {
  const e = email.trim().toLowerCase();
  if (!name.trim()) return { error: "Nama wajib diisi." };
  if (!/^\S+@\S+\.\S+$/.test(e)) return { error: "Format email belum benar." };
  if (pw.length < 6) return { error: "Password minimal 6 karakter." };
  const users = getUsers();
  if (users.some((u) => u.email === e)) return { error: "Email sudah terdaftar, coba login." };
  const user: User = { id: uid(), name: name.trim(), email: e, hash: await hash(pw, e) };
  localStorage.setItem(USERS, JSON.stringify([...users, user]));
  return { user };
}

export async function loginUser(email: string, pw: string): Promise<{ user?: User; error?: string }> {
  const e = email.trim().toLowerCase();
  const u = getUsers().find((x) => x.email === e);
  if (!u || u.hash !== (await hash(pw, e))) return { error: "Email atau password salah." };
  return { user: u };
}
