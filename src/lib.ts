import { DEFAULT_CATEGORIES, seed } from "./data/initialData";
import { DEFAULT_SETTINGS, fixColor, normalizeSettings } from "./data/settings";
import { dateKey, HOUR, keyToDate, uid } from "./utils/common";
import { isAddIntent, parseTaskInput, suggestSubtasks } from "./utils/zeroTokenAi";
import { effUrgency, priorityScore } from "./utils/priority";
import {
  assessDay,
  assessFocus,
  autoSchedule,
  buildWeek,
  dayLabel,
  estMin,
  horizonOf,
  planItemOf,
  planSpread,
  suggestFocus,
  trimDay,
  trimFocus,
  workload,
} from "./utils/workload";

export { DEFAULT_CATEGORIES, seed } from "./data/initialData";
export { DEFAULT_SETTINGS, fixColor, normalizeSettings } from "./data/settings";
export { dateKey, HOUR, keyToDate, uid } from "./utils/common";
export { loadWorkspace, saveWorkspace } from "./hooks/workspaceStorage";
export { getUsers, loginUser, registerUser, SESSION } from "./hooks/authStorage";
export { effUrgency, isMepet, priorityScore, prefs, WEIGHT } from "./utils/priority";
export {
  assessDay,
  assessFocus,
  autoSchedule,
  buildWeek,
  dayLabel,
  estMin,
  horizonOf,
  planItemOf,
  planSpread,
  suggestFocus,
  trimDay,
  trimFocus,
  workload,
} from "./utils/workload";
export { isAddIntent, parseTaskInput, suggestSubtasks } from "./utils/zeroTokenAi";

export type Lang = "id" | "en";
export type Urgency = "urgent" | "sedang" | "santai";
export type Category = string;
export type ColorKey =
  | "sky"
  | "violet"
  | "indigo"
  | "pink"
  | "yellow"
  | "rose"
  | "orange"
  | "fuchsia";
export type CatDef = { name: string; color: ColorKey; custom?: boolean };
export type Subtask = {
  id: string;
  title: string;
  done: boolean;
  plannedDate?: string;
};
export type Task = {
  id: string;
  title: string;
  deadline: string | null;
  urgency: Urgency;
  category: Category | null;
  note: string;
  subtasks: Subtask[];
  plannedDate?: string;
  done: boolean;
  createdAt: number;
  completedAt?: number;
  sample?: boolean;
};
export type ChatAction =
  | { type: "subtasks"; taskId: string; items: string[] }
  | { type: "focus"; ids: string[] }
  | {
      type: "reschedule";
      moves: { taskId: string; subId?: string; plannedDate: string }[];
    };
export type FocusState = { mode: "ai" | "manual"; ids: string[] };
export type AssistantCtx = {
  focusIds: string[];
  focusMode: "ai" | "manual";
  capHours: number;
};
export const FOCUS_SLOTS = 3;
export type SortKey = "smart" | "deadline" | "urgency" | "newest";
export type Settings = {
  nearDays: number;
  autoEscalate: boolean;
  defaultSort: SortKey;
  dailyCap: number;
  focusSlots: number;
  subtaskWarn: boolean;
  metrics: string[];
};
export type TaskDraft = {
  title: string;
  deadline: string | null;
  urgency: Urgency;
  category: Category | null;
  subtasks: { id: string; title: string; checked: boolean }[];
  guessed: { urgency: boolean; category: boolean };
};
export type ChatMsg = {
  id: string;
  role: "user" | "ai";
  text: string;
  action?: ChatAction;
  applied?: boolean;
  draft?: TaskDraft;
  draftState?: "saved" | "dismissed";
  savedId?: string;
};
export type Workspace = {
  tasks: Task[];
  categories: CatDef[];
  chat: ChatMsg[];
  focus: FocusState;
  settings: Settings;
};
export type BackupData = {
  tasks: Task[];
  categories: CatDef[];
  chat: ChatMsg[];
  focus: FocusState;
  settings: Settings;
};
export type User = { id: string; name: string; email: string; hash: string };
export type PlanItem = {
  key: string;
  task: Task;
  sub?: Subtask;
  mins: number;
  date: string;
  carried: boolean;
};
export type WeekDay = {
  i: number;
  start: Date;
  key: string;
  items: PlanItem[];
  mins: number;
  over: boolean;
  reasons: ("cap" | "pileup")[];
};
export type Horizon = "near" | "mid" | "far" | "none";
export type Level = "light" | "moderate" | "heavy";
export type AiReply = { text: string; action?: ChatAction; draft?: TaskDraft };
export type AssistantRequest = {
  prompt: string;
  tasks: Task[];
  history: ChatMsg[];
  lang: Lang;
  categories: CatDef[];
  now: number;
  ctx?: AssistantCtx;
};

export const subProgress = (task: Task) => ({
  done: task.subtasks.filter((subtask) => subtask.done).length,
  total: task.subtasks.length,
});

const locale = (lang: Lang) => (lang === "en" ? "en-US" : "id-ID");
const startOfDay = (date: Date) => {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized.getTime();
};

export function timeStatus(deadline: string | null, now = Date.now(), lang: Lang = "id") {
  if (!deadline)
    return {
      label: lang === "en" ? "No deadline" : "Tanpa deadline",
      tone: "muted" as const,
    };
  const date = new Date(deadline);
  const days = Math.round((startOfDay(date) - startOfDay(new Date(now))) / 86400000);
  if (date.getTime() < now)
    return {
      label: lang === "en" ? "Overdue" : "Lewat Deadline",
      tone: "late" as const,
    };
  if (days === 0)
    return {
      label: lang === "en" ? "Today" : "Hari Ini",
      tone: "soon" as const,
    };
  if (days === 1)
    return {
      label: lang === "en" ? "Tomorrow" : "Besok",
      tone: "soon" as const,
    };
  return {
    label: lang === "en" ? `${days} Days Left` : `Sisa ${days} Hari`,
    tone: days <= 3 ? ("soon" as const) : ("ok" as const),
  };
}

export function fmtDate(iso: string | null, lang: Lang = "id") {
  if (!iso) return "";
  return new Date(iso).toLocaleString(locale(lang), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function toLocalInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function inDays(days: number, hour = 23, minute = 59) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return toLocalInput(date);
}

export function buildBackup(workspace: BackupData) {
  return JSON.stringify(
    {
      app: "tickly",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: workspace,
    },
    null,
    2,
  );
}

export function parseBackup(text: string): BackupData | null {
  try {
    const raw = JSON.parse(text);
    const data = raw?.data ?? raw;
    if (!data || !Array.isArray(data.tasks)) return null;
    const isString = (value: unknown): value is string => typeof value === "string";
    const tasks: Task[] = data.tasks
      .filter((task: Record<string, unknown>) => task && isString(task.id) && isString(task.title))
      .map((task: Record<string, unknown>) => ({
        id: task.id as string,
        title: task.title as string,
        deadline:
          isString(task.deadline) && !Number.isNaN(Date.parse(task.deadline))
            ? task.deadline
            : null,
        urgency: (["urgent", "sedang", "santai"].includes(task.urgency as string)
          ? task.urgency
          : "sedang") as Urgency,
        category: isString(task.category) ? task.category : null,
        note: isString(task.note) ? task.note : "",
        subtasks: Array.isArray(task.subtasks)
          ? (task.subtasks as Record<string, unknown>[])
              .filter((subtask) => subtask && isString(subtask.id) && isString(subtask.title))
              .map((subtask) => ({
                id: subtask.id as string,
                title: subtask.title as string,
                done: !!subtask.done,
                plannedDate: isString(subtask.plannedDate) ? subtask.plannedDate : undefined,
              }))
          : [],
        plannedDate: isString(task.plannedDate) ? task.plannedDate : undefined,
        done: !!task.done,
        createdAt: typeof task.createdAt === "number" ? task.createdAt : Date.now(),
        completedAt: typeof task.completedAt === "number" ? task.completedAt : undefined,
        sample: task.sample ? true : undefined,
      }));
    const categories: CatDef[] =
      Array.isArray(data.categories) && data.categories.length
        ? data.categories
            .filter((category: Record<string, unknown>) => category && isString(category.name))
            .map((category: Record<string, unknown>) =>
              fixColor({
                name: category.name as string,
                color: category.color as ColorKey,
                custom: !!category.custom,
              }),
            )
        : DEFAULT_CATEGORIES;
    return {
      tasks,
      categories,
      chat: Array.isArray(data.chat) ? data.chat : [],
      focus:
        data.focus && Array.isArray(data.focus.ids)
          ? {
              mode: data.focus.mode === "manual" ? "manual" : "ai",
              ids: data.focus.ids.filter(isString),
            }
          : { mode: "ai", ids: [] },
      settings: normalizeSettings(data.settings, data.capHours),
    };
  } catch {
    return null;
  }
}

export function suggestions(lang: Lang, tasks: Task[]): string[] {
  const target =
    tasks.find((task) => !task.done && task.subtasks.length === 0) ??
    tasks.find((task) => !task.done);
  const name = target?.title ?? (lang === "en" ? "[task name]" : "[nama task]");
  return lang === "en"
    ? [
        "Add task CB report due tomorrow 8pm, urgent",
        "Suggest my Main Focus for today",
        "I'm lost, where should I start today?",
        "Check my workload",
        "Spread out my next 7 days",
        "Auto-schedule my unscheduled tasks",
        "Which tasks have far deadlines and can be chipped away slowly?",
        "Which task is most at risk of being late?",
        "Help me plan an order for my tasks",
        `Help me break down "${name}" into sub-tasks`,
      ]
    : [
        "Aku ada tugas laporan CB deadline besok jam 8 malam, urgent",
        "Sarankan Fokus Utama hari ini",
        "Aku bingung, mulai dari mana dulu hari ini?",
        "Cek kepadatan jadwalku",
        "Sebarkan jadwal 7 hari ke depan",
        "Jadwalkan otomatis task yang belum dijadwalkan",
        "Mana tugas yang deadlinenya masih lama / bisa dicicil santai?",
        "Mana task yang paling berisiko telat kalau ditunda?",
        "Bantuin susun urutan jadwal ngerjain tugas yang ada",
        `Bantuin pecah "${name}" jadi sub-task`,
      ];
}

function findTask(text: string, tasks: Task[]) {
  const query = text.toLowerCase();
  const exact = tasks
    .filter((task) => !task.done && query.includes(task.title.toLowerCase()))
    .sort((a, b) => b.title.length - a.title.length)[0];
  if (exact) return exact;
  const words = query.split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  return tasks
    .filter((task) => !task.done)
    .map((task) => ({
      task,
      matches: words.filter((word) =>
        task.title
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .includes(word),
      ).length,
    }))
    .filter((result) => result.matches > 0)
    .sort((a, b) => b.matches - a.matches)[0]?.task;
}

function localAnswer(
  input: string,
  tasks: Task[],
  now: number,
  lang: Lang,
  ctx?: AssistantCtx,
): AiReply {
  const en = lang === "en";
  const active = tasks.filter((task) => !task.done);
  const load = workload(active, now);
  const hours = load.nearHours.toFixed(1).replace(".", en ? "." : ",");
  const dueTasks = active
    .filter((task) => task.deadline)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime());
  const query = input.toLowerCase();
  if (/sub.?task|pecah|break down|split/.test(query)) {
    const task = findTask(input, active);
    if (task) {
      const items = suggestSubtasks(task.title, task.category, lang);
      return {
        text: en ? `Suggested steps for "${task.title}":` : `Saran langkah untuk "${task.title}":`,
        action: { type: "subtasks", taskId: task.id, items },
      };
    }
  }
  if (/spread|sebarkan|merata|reschedule|jadwal ulang/.test(query)) {
    const spread = planSpread(tasks, now, ctx?.capHours ?? 5);
    const moves = spread.moves.map((move) => ({
      taskId: move.item.task.id,
      subId: move.item.sub?.id,
      plannedDate: move.plannedDate,
    }));
    return {
      text: en
        ? `I found ${moves.length} schedule adjustment(s) for the next 7 days.`
        : `Aku menemukan ${moves.length} penyesuaian jadwal untuk 7 hari ke depan.`,
      action: { type: "reschedule", moves },
    };
  }
  if (/auto.?schedule|jadwalkan otomatis/.test(query)) {
    const plan = autoSchedule(tasks, now, ctx?.capHours ?? 5);
    const moves = plan.moves.map((move) => ({
      taskId: move.task.id,
      plannedDate: move.plannedDate,
    }));
    return {
      text: en
        ? `I can schedule ${moves.length} unscheduled task(s).`
        : `Aku bisa menjadwalkan ${moves.length} task yang belum terjadwal.`,
      action: { type: "reschedule", moves },
    };
  }
  if (/focus|fokus|mulai dari mana|start today/.test(query)) {
    const picked = suggestFocus(active, now, ctx?.capHours ?? 5);
    return {
      text: en
        ? `Start with ${picked.tasks.map((task) => task.title).join(", ") || "a small task"}.`
        : `Mulai dari ${picked.tasks.map((task) => task.title).join(", ") || "task kecil"}.`,
      action: { type: "focus", ids: picked.ids },
    };
  }
  if (/load|workload|padat|penuh|kepadatan|sibuk|overload/.test(query)) {
    return {
      text: en
        ? `Your workload is ${load.level}. ${load.near.length} task(s) are due soon, about ${hours} focused hours.`
        : `Beban kerja ${load.level === "heavy" ? "padat" : load.level === "moderate" ? "sedang" : "ringan"}. ${load.near.length} task mepet, sekitar ${hours} jam fokus.`,
    };
  }
  if (/deadline|due|telat|late|risiko/.test(query) && dueTasks.length) {
    const task = dueTasks[0];
    return {
      text: en
        ? `"${task.title}" is the nearest deadline: ${timeStatus(task.deadline, now, lang).label}.`
        : `"${task.title}" punya deadline terdekat: ${timeStatus(task.deadline, now, lang).label}.`,
    };
  }
  const best = suggestFocus(active, now, ctx?.capHours ?? 5).tasks[0];
  return {
    text: en
      ? best
        ? `Start with "${best.title}". Your workload is ${load.level}; ${load.near.length} task(s) are due soon.`
        : "Your active task list is clear. Add a task whenever you're ready."
      : best
        ? `Mulai dari "${best.title}". Beban kerja ${load.level === "heavy" ? "padat" : load.level === "moderate" ? "sedang" : "ringan"}; ${load.near.length} task sedang mepet.`
        : "Daftar task aktifmu kosong. Tambahkan task saat kamu siap.",
  };
}

export async function askAssistant(
  input: string,
  tasks: Task[],
  _history: ChatMsg[],
  lang: Lang,
  categories: CatDef[] = DEFAULT_CATEGORIES,
  ctx?: AssistantCtx,
): Promise<AiReply> {
  const now = Date.now();
  if (isAddIntent(input)) {
    const draft = parseTaskInput(input, categories, now, lang);
    if (draft) {
      return {
        text:
          lang === "en"
            ? "Review this task draft and choose the suggested sub-tasks to save."
            : "Periksa draf task ini dan pilih sub-task yang ingin disimpan.",
        draft,
      };
    }
  }
  return localAnswer(input, tasks, now, lang, ctx);
}

export const parseTask = (input: string, cats: CatDef[], now: number, lang: Lang) =>
  parseTaskInput(input, cats, now, lang);
