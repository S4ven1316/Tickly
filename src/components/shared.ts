import type { ColorKey, Lang, SortKey, User } from "../lib";
import { COLORS } from "../ui";

export type Filter = "semua" | "urgent" | "dekat" | "selesai";

export type Sort = SortKey;

export type AppCtl = {
  dark: boolean;
  setDark: (v: boolean) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
};

export type PlanTarget = { taskId: string; subId?: string };

export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

export const LABEL = "text-xs font-bold uppercase tracking-wider text-slate-400";
