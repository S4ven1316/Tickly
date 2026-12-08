import { useCallback, useEffect, useState } from "react";
import type { Lang, User } from "./lib";
import { I18nContext, LANG_KEY } from "./i18n";
import type { TFn } from "./i18n";
import { EN } from "./i18n";
import { useLocalStorageState } from "./hooks/useLocalStorageState";
import { AuthModal } from "./components/AuthModal";
import AiFloatingButton from "./components/AiFloatingButton";
import Navbar from "./components/Navbar";
import { Workspace } from "./components/Workspace";
import { getCurrentSession, logout, onAuthStateChange, toAppUser } from "./services/authService";
import {
  checkSupabaseConnection,
  isSupabaseConfigured,
} from "./lib/supabaseClient";
import type { SupabaseConnectionStatus } from "./lib/supabaseClient";

const THEME = "taskly.theme";

export default function App() {
  const [dark, setDark] = useLocalStorageState(
    THEME,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    (value) => value === "dark",
  );
  const [lang, setLang] = useLocalStorageState<Lang>(
    LANG_KEY,
    () => "id",
    (value) => (value === "en" ? "en" : "id"),
  );
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<SupabaseConnectionStatus>(
    isSupabaseConfigured ? "checking" : "not-configured",
  );
  const reportSyncError = useCallback((message: string) => setSyncError(message), []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    const check = () => {
      if (!navigator.onLine) {
        setConnectionStatus("unavailable");
        return;
      }
      setConnectionStatus("checking");
      checkSupabaseConnection()
        .then((status) => {
          if (active) setConnectionStatus(status);
        })
        .catch(() => {
          if (active) setConnectionStatus("unavailable");
        });
    };
    const markOffline = () => setConnectionStatus("unavailable");
    check();
    const timer = window.setInterval(check, 30000);
    window.addEventListener("online", check);
    window.addEventListener("offline", markOffline);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("online", check);
      window.removeEventListener("offline", markOffline);
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const unsubscribe = onAuthStateChange((_event, session) => {
      setUser(session?.user ? toAppUser(session.user) : null);
    });
    getCurrentSession()
      .then(setUser)
      .catch((error: unknown) =>
        setSyncError(error instanceof Error ? error.message : "Gagal memuat sesi."),
      );
    return unsubscribe;
  }, []);

  const t: TFn = (id, vars) => {
    let text = lang === "en" ? (EN[id] ?? id) : id;
    if (vars) for (const key in vars) text = text.split(`{${key}}`).join(String(vars[key]));
    return text;
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const signIn = (nextUser: User | null) => {
    setUser(nextUser);
    setAuthOpen(false);
    setAiOpen(false);
  };
  const signOut = async () => {
    try {
      if (isSupabaseConfigured) await logout();
      signIn(null);
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Gagal keluar dari akun.");
    }
  };
  const wsKey = user ? user.id : "guest";

  return (
    <I18nContext.Provider value={{ lang, t }}>
      <div className="min-h-screen bg-canvas font-sans text-fox-black transition-colors dark:bg-fox-black dark:text-slate-100">
        <Navbar
          dark={dark}
          lang={lang}
          user={user}
          onLanguageChange={setLang}
          onThemeToggle={() => setDark((value) => !value)}
          onOpenSettings={() => setSettingsOpen(true)}
          onLogin={() => setAuthOpen(true)}
          onLogout={signOut}
        />
        <div className="mx-auto max-w-7xl px-4 pt-3" role="status" aria-live="polite">
          <div
            title={
              connectionStatus === "setup-required"
                ? "Koneksi ke Supabase berhasil, tetapi schema.sql belum siap atau belum memiliki izin yang dibutuhkan."
                : undefined
            }
            className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connectionStatus === "connected"
                  ? "bg-emerald-500"
                  : connectionStatus === "checking"
                    ? "animate-pulse bg-amber-400"
                    : connectionStatus === "not-configured"
                      ? "bg-slate-400"
                      : "bg-rose-500"
              }`}
            />
            Supabase:{" "}
            {connectionStatus === "connected"
              ? lang === "en" ? "Connected" : "Tersambung"
              : connectionStatus === "checking"
                ? lang === "en" ? "Checking..." : "Memeriksa..."
                : connectionStatus === "not-configured"
                  ? lang === "en" ? "Not configured" : "Belum dikonfigurasi"
                  : connectionStatus === "setup-required"
                    ? lang === "en" ? "Schema/permissions required" : "Schema/izin diperlukan"
                    : lang === "en" ? "Connection failed" : "Koneksi gagal"}
          </div>
        </div>
        {syncError && (
          <div
            role="status"
            className="mx-auto mt-3 max-w-7xl rounded-xl bg-rose-100 px-4 py-2 text-sm text-rose-800 dark:bg-rose-400/15 dark:text-rose-200"
          >
            {syncError}
            <button className="ml-3 font-bold" onClick={() => setSyncError("")}>
              ×
            </button>
          </div>
        )}
        <Workspace
          key={wsKey}
          wsKey={wsKey}
          userName={user?.name ?? null}
          aiOpen={aiOpen}
          setAiOpen={setAiOpen}
          settingsOpen={settingsOpen}
          setSettingsOpen={setSettingsOpen}
          onSyncError={reportSyncError}
          ctl={{
            dark,
            setDark,
            lang,
            setLang,
            user,
            onLogin: () => setAuthOpen(true),
            onLogout: signOut,
          }}
        />
        {!aiOpen && <AiFloatingButton onClick={() => setAiOpen(true)} />}
        {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onDone={signIn} />}
      </div>
    </I18nContext.Provider>
  );
}
