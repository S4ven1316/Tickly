import { useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import { askAssistant, assessDay, buildBackup, buildWeek, dateKey, dayLabel, effUrgency, estMin, fmtDate, getUsers, HOUR, horizonOf, inDays, isMepet, keyToDate, loadWorkspace, loginUser, normalizeSettings, parseBackup, planItemOf, prefs, priorityScore, registerUser, saveWorkspace, seed, subProgress, suggestFocus, suggestions, timeStatus, toLocalInput, trimDay, uid, WEIGHT } from "../lib";
import type { AssistantCtx, BackupData, CatDef, Category, ChatMsg, ColorKey, FocusState, Lang, PlanItem, Settings, SortKey, Subtask, Task, TaskDraft, Urgency, User, WeekDay } from "../lib";
import { catBadge, COLORS, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";
import { EN, I18nContext, LANG_KEY, useI18n } from "../i18n";
import { useEsc } from "../hooks/useEsc";

export function AuthModal({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (u: User | null) => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEsc(onClose);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r =
      mode === "login"
        ? await loginUser(email, pw)
        : await registerUser(name, email, pw);
    setBusy(false);
    if (r.error) return setError(r.error);
    onDone(r.user!);
  };
  const field =
    "w-full rounded-xl border border-stone-200 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-200/50 dark:border-white/10 dark:focus:ring-orange-400/20";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal
        className="anim-pop relative w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-800"
      >
        <button
          onClick={onClose}
          aria-label={t("Tutup")}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 dark:hover:bg-white/10"
        >
          <Icon d={ICONS.x} />
        </button>
        <h2 className="text-xl font-extrabold">
          {mode === "login" ? t("Selamat datang kembali") : t("Buat akunmu")}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("Data tersimpan di browser ini (simulasi akun lokal).")}
        </p>
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-sm font-bold dark:bg-slate-900/60">
          {(["login", "register"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`rounded-lg py-1.5 transition ${mode === m ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-400"}`}
            >
              {m === "login" ? t("Login") : t("Register")}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-4 space-y-3">
          {mode === "register" && (
            <input
              className={field}
              placeholder={t("Nama")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          )}
          <input
            className={field}
            type="email"
            placeholder={t("Email")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            className={field}
            type="password"
            placeholder={t("Password (min. 6 karakter)")}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
          />
          {error && (
            <p className="text-xs font-medium text-rose-500">{t(error)}</p>
          )}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-orange-400 py-2.5 text-sm font-bold text-white transition hover:bg-orange-500 disabled:opacity-60"
          >
            {mode === "login" ? t("Masuk") : t("Daftar & Masuk")}
          </button>
        </form>
        <button
          onClick={() => onDone(null)}
          className="mt-3 w-full rounded-xl py-2 text-sm font-semibold text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
        >
          {t("Lanjut sebagai Tamu")}
        </button>
      </div>
    </div>
  );
}
