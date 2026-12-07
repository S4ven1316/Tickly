import { DEFAULT_CATEGORIES, seed } from "../data/initialData";
import { DEFAULT_SETTINGS, fixColor, normalizeSettings } from "../data/settings";
import type { Lang, Settings, Task, Workspace } from "../lib";

export const wsKey = (k: string) => `taskly.ws.${k}`;

export function loadWorkspace(key: string, lang: Lang = "id"): Workspace {
  try {
    const raw = localStorage.getItem(wsKey(key));
    if (raw) {
      const w = JSON.parse(raw) as Partial<Workspace>;
      return {
        tasks: (w.tasks ?? []).map((t) => ({ ...t, subtasks: t.subtasks ?? [] })),
        categories: w.categories?.length ? w.categories.map(fixColor) : DEFAULT_CATEGORIES,
        chat: w.chat ?? [],
        focus: w.focus ?? { mode: "ai", ids: [] },
        settings: normalizeSettings(
          (w as { settings?: Partial<Settings> }).settings,
          (w as { capHours?: number }).capHours,
        ),
      };
    }
    if (key === "guest") {
      const old = localStorage.getItem("taskly.tasks.v2");
      if (old) {
        return {
          tasks: (JSON.parse(old) as Task[]).map((t) => ({ ...t, subtasks: t.subtasks ?? [] })),
          categories: DEFAULT_CATEGORIES,
          chat: JSON.parse(localStorage.getItem("taskly.chat.v1") ?? "[]"),
          focus: { mode: "ai", ids: [] },
          settings: DEFAULT_SETTINGS,
        };
      }
    }
  } catch {
    /* ignore */
  }
  return {
    tasks: seed(lang),
    categories: DEFAULT_CATEGORIES,
    chat: [],
    focus: { mode: "ai", ids: [] },
    settings: DEFAULT_SETTINGS,
  };
}

export const saveWorkspace = (key: string, w: Workspace) =>
  localStorage.setItem(wsKey(key), JSON.stringify(w));
