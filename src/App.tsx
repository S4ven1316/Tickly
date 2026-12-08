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
import { isSupabaseConfigured } from "./lib/supabaseClient";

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
  const reportSyncError = useCallback((message: string) => setSyncError(message), []);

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
