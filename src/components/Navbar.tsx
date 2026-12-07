import { useState } from "react";
import type { Lang, User } from "../lib";
import { Icon, ICONS } from "../ui";
import { useI18n } from "../i18n";
import FoxLogo from "./FoxLogo";

type Props = {
  dark: boolean;
  lang: Lang;
  user: User | null;
  onLanguageChange: (lang: Lang) => void;
  onThemeToggle: () => void;
  onOpenSettings: () => void;
  onLogin: () => void;
  onLogout: () => void;
};

export default function Navbar({
  dark,
  lang,
  user,
  onLanguageChange,
  onThemeToggle,
  onOpenSettings,
  onLogin,
  onLogout,
}: Props) {
  const { t } = useI18n();
  const [menu, setMenu] = useState(false);

  return (
    <nav className="sticky top-0 z-30 border-b border-stone-200/80 bg-canvas/80 backdrop-blur dark:border-white/10 dark:bg-slate-900/80">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <FoxLogo />
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t("Ganti bahasa")}
            className="hidden rounded-xl bg-white p-0.5 text-xs font-bold shadow-sm dark:bg-white/10 sm:flex"
          >
            {(["id", "en"] as const).map((value) => (
              <button
                key={value}
                onClick={() => onLanguageChange(value)}
                aria-pressed={lang === value}
                className={`rounded-[10px] px-2.5 py-1.5 transition ${lang === value ? "bg-fox-espresso text-white dark:bg-orange-400" : "text-slate-500 hover:text-fox-black dark:text-slate-300"}`}
              >
                {value.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={onOpenSettings}
            aria-label={t("Pengaturan")}
            title={t("Pengaturan")}
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/10"
          >
            <Icon d={ICONS.settings} className="h-5 w-5" />
          </button>
          <button
            onClick={onThemeToggle}
            aria-label={t("Ganti tema")}
            className="hidden h-10 w-10 place-items-center rounded-xl text-slate-600 transition hover:rotate-12 hover:bg-white/60 dark:text-amber-200 dark:hover:bg-white/10 sm:grid"
          >
            <Icon d={dark ? ICONS.sun : ICONS.moon} className="h-5 w-5" />
          </button>
          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenu((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white py-1.5 pl-1.5 pr-3 text-sm font-semibold shadow-sm dark:border-white/10 dark:bg-slate-800"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-100 text-xs font-extrabold text-orange-600 dark:bg-orange-400/15 dark:text-orange-300">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-28 truncate sm:inline">{user.name}</span>
              </button>
              {menu && (
                <div className="anim-pop absolute right-0 mt-2 w-56 rounded-2xl border border-stone-200 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-slate-800">
                  <p className="truncate px-3 pb-2 pt-1 text-xs text-slate-400">{user.email}</p>
                  <button
                    onClick={() => {
                      onLogout();
                      setMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-white/10"
                  >
                    <Icon d={ICONS.logout} /> {t("Keluar")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onLogin}
              className="rounded-xl bg-fox-espresso px-3 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 sm:px-4 dark:bg-orange-300 dark:text-fox-black"
            >
              {t("Login")}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
