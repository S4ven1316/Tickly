import { useEffect, useState } from "react";
import { getUsers, SESSION } from "./lib";
import type { Lang, User } from "./lib";
import { I18nContext, LANG_KEY } from "./i18n";
import type { TFn } from "./i18n";
import { EN } from "./i18n";
import { useLocalStorageState } from "./hooks/useLocalStorageState";
import { AuthModal } from "./components/AuthModal";
import AiFloatingButton from "./components/AiFloatingButton";
import Navbar from "./components/Navbar";
import { Workspace } from "./components/Workspace";

const THEME = "taskly.theme";

/* ---------- Shell: navbar, tema, bahasa, sesi ---------- */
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
  const [session, setSession] = useLocalStorageState<string>(SESSION, () => "guest");
  const [users, setUsers] = useState<User[]>(getUsers);
  const [authOpen, setAuthOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const user = users.find((u) => u.id === session) ?? null;
  const wsKey = user ? user.id : "guest";

  const t: TFn = (id, vars) => {
    let s = lang === "en" ? (EN[id] ?? id) : id;
    if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
    return s;
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const signIn = (u: User | null) => {
    const id = u ? u.id : "guest";
    setUsers(getUsers());
    setSession(id);
    setAuthOpen(false);
    setAiOpen(false);
  };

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
          onLogout={() => signIn(null)}
        />

        <Workspace
          key={wsKey}
          wsKey={wsKey}
          userName={user?.name ?? null}
          aiOpen={aiOpen}
          setAiOpen={setAiOpen}
          settingsOpen={settingsOpen}
          setSettingsOpen={setSettingsOpen}
          ctl={{
            dark,
            setDark,
            lang,
            setLang,
            user,
            onLogin: () => setAuthOpen(true),
            onLogout: () => signIn(null),
          }}
        />

        {!aiOpen && <AiFloatingButton onClick={() => setAiOpen(true)} />}
        {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onDone={signIn} />}
      </div>
    </I18nContext.Provider>
  );
}

type SettingsTab = "priority" | "workflow" | "dashboard" | "data";

/* ---------- Kartu pratinjau task di chat AI ---------- */

/* ---------- AI Assistant drawer ---------- */
