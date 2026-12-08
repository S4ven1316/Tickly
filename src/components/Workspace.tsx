import { useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import {
  assessDay,
  buildBackup,
  buildWeek,
  dateKey,
  effUrgency,
  estMin,
  HOUR,
  horizonOf,
  isMepet,
  loadWorkspace,
  normalizeSettings,
  planItemOf,
  prefs,
  priorityScore,
  seed,
  suggestFocus,
  trimDay,
  uid,
  WEIGHT,
} from "../lib";
import type {
  AssistantCtx,
  BackupData,
  CatDef,
  Category,
  ChatMsg,
  FocusState,
  PlanItem,
  Settings,
  Task,
  TaskDraft,
} from "../lib";
import { COLORS, Icon, ICONS } from "../ui";
import { useI18n } from "../i18n";
import type { AppCtl, Filter, Sort } from "./shared";

import { useEsc } from "../hooks/useEsc";
import { useInitialWorkspace } from "../hooks/useWorkspaceStorage";
import { wsKey as workspaceStorageKey } from "../hooks/workspaceStorage";
import { loadSettings, saveCategories, saveSettings } from "../services/settingsService";
import { loadTasks, normalizeCloudTaskIds, saveTasks } from "../services/taskService";
import { WeekView } from "./SevenDayPlanner";
import { OverloadGuard } from "./WarningModals";
import { EmptyState } from "./TaskListSection";
import { Celebration } from "./TaskEditor";
import { QuickAddBar } from "./QuickAddBar";
import { TaskCard } from "./TaskCard";
import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { SubtaskWarningModal } from "./SubtaskWarningModal";
import { SettingsModal, CategoryModal } from "./SettingsModal";
import { AssistantDrawer } from "./AiAssistantSidebar";
import { DashboardSplit } from "./DashboardSplit";
import { MetricsColumn } from "./MetricsColumn";
import { TopFocusPanel } from "./TopFocusPanel";

export function Workspace({
  wsKey,
  userName,
  aiOpen,
  setAiOpen,
  settingsOpen,
  setSettingsOpen,
  onSyncError,
  ctl,
}: {
  wsKey: string;
  userName: string | null;
  aiOpen: boolean;
  setAiOpen: (v: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (v: boolean) => void;
  onSyncError: (message: string) => void;
  ctl: AppCtl;
}) {
  const { t, lang } = useI18n();
  const init = useInitialWorkspace(wsKey, lang);
  const [tasks, setTasks] = useState<Task[]>(init.tasks);
  const [cats, setCats] = useState<CatDef[]>(init.categories);
  const [chat, setChat] = useState<ChatMsg[]>(init.chat);
  const [focusState, setFocusState] = useState<FocusState>(init.focus);
  const [settings, setSettings] = useState<Settings>(init.settings);
  const [cloudReady, setCloudReady] = useState(!ctl.user);
  const syncQueue = useRef(Promise.resolve());
  const [guard, setGuard] = useState<{
    fresh: PlanItem[];
    moved: PlanItem[];
    a: ReturnType<typeof assessDay>;
    key: string;
  } | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [ackKey, setAckKey] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tab, setTab] = useState<"list" | "week">("list");
  const [aiPrompt, setAiPrompt] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [catFilter, setCatFilter] = useState<Category | "all">("all");
  const [sort, setSort] = useState<Sort>(init.settings.defaultSort);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [warnId, setWarnId] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [burst, setBurst] = useState<{ id: number; msg: string } | null>(null);

  const workspaceData = useMemo(
    () => ({
      tasks,
      categories: cats,
      chat,
      focus: focusState,
      settings,
    }),
    [tasks, cats, chat, focusState, settings],
  );
  useEffect(() => {
    if (!ctl.user) {
      localStorage.setItem(workspaceStorageKey(wsKey), JSON.stringify(workspaceData));
    }
  }, [ctl.user, wsKey, workspaceData]);

  useEffect(() => {
    const userId = ctl.user?.id;
    if (!userId) {
      setCloudReady(true);
      return;
    }
    let cancelled = false;
    setCloudReady(false);
    Promise.all([loadTasks(userId), loadSettings(userId)])
      .then(async ([remoteTasks, remoteSettings]) => {
        if (cancelled) return;
        const hasGuestStorage = Boolean(
          localStorage.getItem(workspaceStorageKey("guest")) ||
            localStorage.getItem("taskly.tasks.v2"),
        );
        let nextTasks = remoteTasks;
        let nextCategories = remoteSettings.categories;
        let nextSettings = remoteSettings.settings;
        let nextLanguage = remoteSettings.language;
        let nextTheme = remoteSettings.theme;
        let nextChat = [] as ChatMsg[];
        let nextFocus: FocusState = {
          mode: "manual",
          ids: remoteTasks
            .filter((task) => task.focusOrder !== null && task.focusOrder !== undefined)
            .sort((a, b) => (a.focusOrder ?? 0) - (b.focusOrder ?? 0))
            .map((task) => task.id),
        };
        const local = hasGuestStorage ? loadWorkspace("guest", lang) : null;
        if (!remoteTasks.length && local?.tasks.some((task) => !task.sample)) {
          const shouldMigrate = window.confirm(
            lang === "en"
              ? "You have local Guest Mode tasks. Sync/move them to this account?"
              : "Ada tugas lokal di Guest Mode. Sinkronkan/pindahkan tugas lokal ke akun ini?",
          );
          if (shouldMigrate) {
            const localTasks = local.tasks.filter((task) => !task.sample);
            const normalized = normalizeCloudTaskIds(localTasks);
            const localFocus = local.focus.ids.map((key) => {
              for (const [oldId, newId] of normalized.idMap) {
                if (key === oldId) return newId;
                if (key.startsWith(`${oldId}:`)) return `${newId}${key.slice(oldId.length)}`;
              }
              return key;
            });
            await saveCategories(userId, local.categories);
            await saveSettings(userId, local.settings, ctl.user?.name, {
              language: lang,
              theme: ctl.dark ? "dark" : "light",
            });
            nextTasks = await saveTasks(userId, normalized.tasks, local.categories, localFocus);
            nextCategories = local.categories;
            nextSettings = local.settings;
            nextLanguage = lang;
            nextTheme = ctl.dark ? "dark" : "light";
            nextChat = local.chat;
            nextFocus = { ...local.focus, ids: localFocus };
          }
        }
        if (cancelled) return;
        ctl.setLang(nextLanguage);
        ctl.setDark(nextTheme === "dark");
        setTasks(nextTasks);
        setCats(nextCategories);
        setSettings(nextSettings);
        setSort(nextSettings.defaultSort);
        setChat(nextChat);
        setFocusState(nextFocus);
        setCloudReady(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) onSyncError(error instanceof Error ? error.message : "Gagal memuat data akun.");
      });
    return () => {
      cancelled = true;
    };
  }, [ctl.user?.id]);

  useEffect(() => {
    if (!ctl.user || !cloudReady) return;
    const timer = window.setTimeout(() => {
      syncQueue.current = syncQueue.current
        .catch(() => undefined)
        .then(async () => {
          await saveTasks(ctl.user!.id, tasks, cats, focusState.ids);
          await saveSettings(ctl.user!.id, settings, ctl.user!.name, {
            language: ctl.lang,
            theme: ctl.dark ? "dark" : "light",
          });
        });
      syncQueue.current.catch((error: unknown) =>
        onSyncError(error instanceof Error ? error.message : "Perubahan belum tersinkron."),
      );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    ctl.user?.id,
    ctl.user?.name,
    ctl.lang,
    ctl.dark,
    cloudReady,
    tasks,
    cats,
    settings,
    focusState,
    onSyncError,
  ]);
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    if (!burst) return;
    const to = setTimeout(() => setBurst(null), 2400);
    return () => clearTimeout(to);
  }, [burst]);
  const celebrate = (msg: string) => setBurst({ id: Date.now(), msg });

  // Sinkronkan preferensi ke logika (batas mepet, auto-eskalasi, jumlah slot) sebelum perhitungan turunan.
  prefs.nearDays = settings.nearDays;
  prefs.autoEscalate = settings.autoEscalate;
  prefs.focusSlots = settings.focusSlots;
  const capHours = settings.dailyCap;
  const slots = settings.focusSlots;
  const nearDays = settings.nearDays;
  const pk = `${settings.nearDays}|${settings.autoEscalate}|${settings.focusSlots}`;
  const setCapHours = (fn: (h: number) => number) =>
    setSettings((p) => normalizeSettings({ ...p, dailyCap: fn(p.dailyCap) }));
  const updateSettings = (p: Partial<Settings>) => {
    setSettings((prev) => normalizeSettings({ ...prev, ...p }));
    if (p.defaultSort) setSort(p.defaultSort);
  };

  const active = tasks.filter((x) => !x.done);
  const doneCount = tasks.length - active.length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const hasSamples = tasks.some((x) => x.sample);
  const urgentCount = active.filter((x) => effUrgency(x, now).level === "urgent").length;
  const mepetCount = active.filter((x) => isMepet(x, now)).length;
  const detail = tasks.find((x) => x.id === detailId) ?? null;
  const warnTask = tasks.find((x) => x.id === warnId) ?? null;

  const fmtH = (m: number) => (m / 60).toFixed(1).replace(".", lang === "en" ? "." : ",");
  const week = useMemo(() => buildWeek(tasks, now, capHours), [tasks, now, capHours, pk]);

  /* Fokus Utama = rencana pengerjaan Hari Ini (plannedDate hari ini atau tertinggal), urut sesuai susunan manual
   * (focusState.ids berisi kunci item) lalu prioritas. Slot yang kosong (< 3) diisi saran AI yang ditandai "Disarankan AI". */
  const todayKey = week.days[0].key;
  const tomorrowKey = week.days[1].key;
  const todayItems = week.days[0].items;
  const todayLoad = week.days[0];
  const ordered = useMemo(() => {
    const idx = (k: string) => {
      const n = focusState.ids.indexOf(k);
      return n < 0 ? 1e6 : n;
    };
    return [...todayItems].sort(
      (a, b) => idx(a.key) - idx(b.key) || priorityScore(b.task, now) - priorityScore(a.task, now),
    );
  }, [todayItems, focusState, now, pk]);
  const planned = ordered.slice(0, slots);
  const plannedExtra = Math.max(0, ordered.length - slots);
  const aiSuggest = useMemo(() => {
    const free = slots - planned.length;
    const remMin = capHours * 60 - todayLoad.mins;
    if (free <= 0 || (todayItems.length && remMin < 45)) return [] as Task[];
    const inToday = new Set(todayItems.map((i) => i.task.id));
    // kandidat: belum dijadwalkan, atau dijadwalkan nanti tetapi deadline-nya sudah mepet
    const pool = tasks.filter(
      (x) =>
        !x.done &&
        !inToday.has(x.id) &&
        !dismissed.includes(x.id) &&
        !x.subtasks.some((s) => !s.done && s.plannedDate) &&
        (!x.plannedDate || (x.plannedDate > todayKey && horizonOf(x, now) === "near")),
    );
    const picked = suggestFocus(pool, now, todayItems.length ? remMin / 60 : capHours).tasks;
    let acc = 0;
    return picked
      .filter((x) => {
        const m = estMin(x);
        if (todayItems.length && acc + m > remMin) return false;
        acc += m;
        return true;
      })
      .slice(0, free);
  }, [
    tasks,
    todayItems,
    planned.length,
    slots,
    todayLoad.mins,
    capHours,
    dismissed,
    todayKey,
    now,
    pk,
  ]);
  const pickerList = active
    .filter((x) => !todayItems.some((i) => i.task.id === x.id))
    .sort((a, b) => priorityScore(b, now) - priorityScore(a, now))
    .slice(0, 6);
  const overDays = week.days.filter((d) => d.over).length;
  // Rencana pengerjaan: hanya mengubah plannedDate (task atau sub-task), deadline asli tidak pernah berubah. null = hapus rencana.
  const planTarget = (target: { taskId: string; subId?: string }, date: string | null) =>
    patch(target.taskId, (x) =>
      target.subId
        ? {
            ...x,
            subtasks: x.subtasks.map((s) =>
              s.id === target.subId ? { ...s, plannedDate: date ?? undefined } : s,
            ),
          }
        : { ...x, plannedDate: date ?? undefined },
    );
  const askAi = (kind: "spread" | "auto") => {
    setAiOpen(true);
    setAiPrompt(
      kind === "spread"
        ? t("Bantu sebarkan jadwal 7 hari ke depan, ada hari yang terlalu menumpuk")
        : t("Jadwalkan otomatis task yang belum dijadwalkan"),
    );
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = tasks.filter((x) => {
      if (
        q &&
        !(
          x.title.toLowerCase().includes(q) ||
          (x.category ?? "").toLowerCase().includes(q) ||
          t(x.category ?? "")
            .toLowerCase()
            .includes(q)
        )
      )
        return false;
      if (catFilter !== "all" && x.category !== catFilter) return false;
      if (filter === "selesai") return x.done;
      if (x.done) return false;
      if (filter === "urgent") return effUrgency(x, now).level === "urgent";
      if (filter === "dekat")
        return !!x.deadline && new Date(x.deadline).getTime() - now < nearDays * 24 * HOUR;
      return true;
    });
    const dl = (x: Task) => (x.deadline ? new Date(x.deadline).getTime() : Infinity);
    list = [...list].sort((a, b) => {
      if (filter === "selesai") return (b.completedAt ?? 0) - (a.completedAt ?? 0);
      switch (sort) {
        case "deadline":
          return dl(a) - dl(b);
        case "urgency":
          return (
            WEIGHT[effUrgency(b, now).level] - WEIGHT[effUrgency(a, now).level] || dl(a) - dl(b)
          );
        case "newest":
          return b.createdAt - a.createdAt;
        default:
          return priorityScore(b, now) - priorityScore(a, now);
      }
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, query, filter, catFilter, sort, now, lang, pk]);

  const patch = (id: string, fn: (x: Task) => Task) =>
    setTasks((ts) => ts.map((x) => (x.id === id ? fn(x) : x)));
  const setDone = (id: string, done: boolean) => {
    patch(id, (x) => ({
      ...x,
      done,
      completedAt: done ? Date.now() : undefined,
    }));
    if (done) celebrate("Yeay, task selesai!");
  };
  // Menyelesaikan task dengan sub-task yang belum beres memicu dialog peringatan.
  const requestToggle = (id: string) => {
    const x = tasks.find((y) => y.id === id);
    if (!x) return;
    if (x.done) return setDone(id, false);
    if (settings.subtaskWarn && x.subtasks.some((s) => !s.done)) return setWarnId(id);
    setDone(id, true);
  };
  const completeAll = (id: string) => {
    patch(id, (x) => ({
      ...x,
      done: true,
      completedAt: Date.now(),
      subtasks: x.subtasks.map((s) => ({ ...s, done: true })),
    }));
    setWarnId(null);
    celebrate("Yeay, task selesai!");
  };
  const remove = (id: string) => {
    setTasks((ts) => ts.filter((x) => x.id !== id));
    setDetailId(null);
  };
  const add = (x: Task) => setTasks((ts) => [x, ...ts]);
  const openDetail = (id: string) => {
    setAiOpen(false);
    setDetailId(id);
  };
  const pushAi = (text: string) => setChat((c) => [...c, { id: uid(), role: "ai", text }]);
  const applyAction = (msgId: string) => {
    const m = chat.find((c) => c.id === msgId);
    if (!m?.action || m.applied) return;
    const a = m.action;
    if (a.type === "subtasks")
      patch(a.taskId, (x) => ({
        ...x,
        subtasks: [...x.subtasks, ...a.items.map((title) => ({ id: uid(), title, done: false }))],
      }));
    else if (a.type === "focus")
      scheduleToday(
        a.ids
          .map((id) => tasks.find((x) => x.id === id))
          .filter((x): x is Task => !!x)
          .map((x) => planItemOf(x, undefined, todayKey)),
      );
    else
      a.moves.forEach(
        (mv) =>
          mv.plannedDate && planTarget({ taskId: mv.taskId, subId: mv.subId }, mv.plannedDate),
      );
    setChat((c) => c.map((y) => (y.id === msgId ? { ...y, applied: true } : y)));
  };

  /* --- Sinkronisasi Fokus Utama <-> Rencana 7 Hari + guardrail beban --- */
  const targetOf = (it: PlanItem) => ({
    taskId: it.task.id,
    subId: it.sub?.id,
  });
  // Menambah item ke rencana Hari Ini; jika beban melewati batas atau menumpuk, tampilkan peringatan (Tetap Mau / Oke).
  const scheduleToday = (items: PlanItem[]) => {
    const fresh = items.filter((it) => !todayItems.some((e) => e.key === it.key));
    if (!fresh.length) return;
    const all = [...todayItems, ...fresh];
    const a = assessDay(all, capHours, now);
    const key = `${all
      .map((i) => i.key)
      .sort()
      .join(",")}|${capHours}`;
    if (a.over && key !== ackKey) {
      setGuard({
        fresh,
        moved: trimDay(all, capHours, now, todayKey).moved,
        a,
        key,
      });
      return;
    }
    fresh.forEach((it) => planTarget(targetOf(it), todayKey));
  };
  const addTaskToday = (id: string) => {
    const x = tasks.find((y) => y.id === id);
    if (x) {
      setPickerOpen(false);
      scheduleToday([planItemOf(x, undefined, todayKey)]);
    }
  };
  const pushTomorrow = (it: PlanItem) => planTarget(targetOf(it), tomorrowKey);
  // Dipakai tab Rencana 7 Hari dan kartu lain: menjadwalkan ke Hari Ini melewati guardrail yang sama.
  const planGuarded = (target: { taskId: string; subId?: string }, date: string | null) => {
    if (date === todayKey) {
      const x = tasks.find((y) => y.id === target.taskId);
      if (x) {
        scheduleToday([
          planItemOf(
            x,
            x.subtasks.find((s) => s.id === target.subId),
            todayKey,
          ),
        ]);
        return;
      }
    }
    planTarget(target, date);
  };
  const moveFocus = (key: string, dir: -1 | 1) => {
    const keys = ordered.map((i) => i.key);
    const idx = keys.indexOf(key);
    const to = idx + dir;
    if (idx < 0 || to < 0 || to >= keys.length) return;
    [keys[idx], keys[to]] = [keys[to], keys[idx]];
    setFocusState({ mode: "manual", ids: keys });
  };
  const finishItem = (it: PlanItem) => {
    if (it.sub)
      patch(it.task.id, (x) => ({
        ...x,
        subtasks: x.subtasks.map((s) => (s.id === it.sub!.id ? { ...s, done: true } : s)),
      }));
    else requestToggle(it.task.id);
  };
  const guardKeep = () => {
    if (!guard) return;
    setAckKey(guard.key);
    guard.fresh.forEach((it) => planTarget(targetOf(it), todayKey));
    pushAi(t("Siap, urutan pilihanmu kupertahankan. Semangat, dan jangan lupa istirahat ya."));
    setGuard(null);
  };
  // "Oke": kelebihan item digeser ke Besok di Rencana 7 Hari; deadline asli tidak berubah.
  const guardAccept = () => {
    if (!guard) return;
    const movedKeys = new Set(guard.moved.map((i) => i.key));
    guard.fresh.forEach((it) =>
      planTarget(targetOf(it), movedKeys.has(it.key) ? tomorrowKey : todayKey),
    );
    guard.moved
      .filter((it) => !guard.fresh.some((f) => f.key === it.key))
      .forEach((it) => planTarget(targetOf(it), tomorrowKey));
    const names = guard.moved.map((i) => `"${i.sub ? i.sub.title : i.task.title}"`).join(", ");
    if (names)
      pushAi(
        t("Oke, kugeser {names} ke Besok di Rencana 7 Hari. Deadline asli tidak berubah.", {
          names,
        }),
      );
    setGuard(null);
  };
  /* --- Akun & Data --- */
  const exportData = () => {
    const blob = new Blob(
      [
        buildBackup({
          tasks,
          categories: cats,
          chat,
          focus: focusState,
          settings,
        }),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tickly-backup-${dateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const importData = (d: BackupData) => {
    setTasks(d.tasks);
    setCats(d.categories);
    setChat(d.chat);
    setFocusState(d.focus);
    setSettings(d.settings);
    setSort(d.settings.defaultSort);
    setDismissed([]);
    setDetailId(null);
    setCatFilter("all");
  };
  const focusIds = planned.map((i) => i.task.id);
  const focusCtx: AssistantCtx = {
    focusIds,
    focusMode: planned.length ? "manual" : "ai",
    capHours,
  };
  const updateDraft = (msgId: string, fn: (d: TaskDraft) => TaskDraft) =>
    setChat((c) =>
      c.map((m) => (m.id === msgId && m.draft && !m.draftState ? { ...m, draft: fn(m.draft) } : m)),
    );
  // Simpan draf dari chat AI ke daftar task dengan 1 klik (hanya sub-task yang dicentang ikut).
  const saveDraft = (msgId: string) => {
    const m = chat.find((c) => c.id === msgId);
    if (!m?.draft || m.draftState) return;
    const d = m.draft;
    const id = uid();
    add({
      id,
      title: d.title.trim() || t("Tanpa judul"),
      deadline: d.deadline,
      urgency: d.urgency,
      category: d.category,
      note: "",
      subtasks: d.subtasks
        .filter((x) => x.checked && x.title.trim())
        .map((x) => ({ id: uid(), title: x.title.trim(), done: false })),
      done: false,
      createdAt: Date.now(),
    });
    setChat((c) => c.map((x) => (x.id === msgId ? { ...x, draftState: "saved", savedId: id } : x)));
  };
  const dismissDraft = (msgId: string) =>
    setChat((c) => c.map((x) => (x.id === msgId ? { ...x, draftState: "dismissed" } : x)));
  const deleteCat = (name: string) => {
    setCats((c) => c.filter((x) => x.name !== name));
    if (catFilter === name) setCatFilter("all");
  };

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "semua", label: t("Semua"), count: active.length },
    { id: "urgent", label: t("Tugas Urgent"), count: urgentCount },
    {
      id: "dekat",
      label: t("Deadline Dekat"),
      count: active.filter(
        (x) => x.deadline && new Date(x.deadline).getTime() - now < nearDays * 24 * HOUR,
      ).length,
    },
    { id: "selesai", label: t("Selesai"), count: doneCount },
  ];
  const hour = new Date().getHours();
  const greeting = t(
    hour < 11
      ? "Selamat pagi"
      : hour < 15
        ? "Selamat siang"
        : hour < 19
          ? "Selamat sore"
          : "Selamat malam",
  );
  const metricDefs: Record<
    string,
    { label: string; value: string | number; hint: string; tint: string }
  > = {
    active: {
      label: t("Task Aktif"),
      value: active.length,
      hint: t("belum selesai"),
      tint: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-200",
    },
    urgent: {
      label: t("Tugas Urgent"),
      value: urgentCount,
      hint: t("butuh perhatian"),
      tint: "bg-rose-100 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300",
    },
    mepet: {
      label: t("Mepet"),
      value: mepetCount,
      hint: t("deadline ≤ {n} hari", { n: nearDays }),
      tint: "bg-amber-100 text-amber-700 dark:bg-amber-300/15 dark:text-amber-200",
    },
    done: {
      label: t("Selesai"),
      value: `${progress}%`,
      hint: t("{done} dari {total} task", {
        done: doneCount,
        total: tasks.length,
      }),
      tint: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    },
  };
  cats.forEach((c) => {
    metricDefs[`cat:${c.name}`] = {
      label: `#${t(c.name)}`,
      value: active.filter((x) => x.category === c.name).length,
      hint: t("task aktif"),
      tint: COLORS[c.color].badge,
    };
  });
  const stats = settings.metrics.filter((id) => metricDefs[id]).map((id) => metricDefs[id]);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-8 sm:px-6">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {greeting}
        {userName ? `, ${userName}` : ""} 👋
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
        {userName ? t("Workspace kamu") : t("Workspace tamu")}
      </h1>

      <DashboardSplit ariaLabel={t("Ringkasan")}>
        <MetricsColumn
          stats={stats}
          progress={progress}
          doneCount={doneCount}
          total={tasks.length}
        />
        <TopFocusPanel
          slots={slots}
          planned={planned}
          todayLoad={todayLoad}
          capHours={capHours}
          setCapHours={setCapHours}
          active={active}
          tasks={tasks}
          openDetail={openDetail}
          moveFocus={moveFocus}
          ordered={ordered}
          pushTomorrow={pushTomorrow}
          finishItem={finishItem}
          aiSuggest={aiSuggest}
          setDismissed={setDismissed}
          plannedExtra={plannedExtra}
          setTab={setTab}
          focusState={focusState}
          setFocusState={setFocusState}
          pickerList={pickerList}
          pickerOpen={pickerOpen}
          setPickerOpen={setPickerOpen}
          addTaskToday={addTaskToday}
          scheduleToday={scheduleToday}
          todayKey={todayKey}
          now={now}
          lang={lang}
          cats={cats}
          fmtH={fmtH}
        />
      </DashboardSplit>

      <div
        role="tablist"
        className="mt-6 inline-flex rounded-2xl bg-white p-1 shadow-sm dark:bg-white/10"
      >
        {(
          [
            ["list", "Daftar Task"],
            ["week", "Rencana 7 Hari"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`relative rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? "bg-fox-espresso text-white shadow dark:bg-orange-400" : "text-slate-500 hover:text-fox-black dark:text-slate-300 dark:hover:text-white"}`}
          >
            {t(label)}
            {id === "week" && overDays > 0 && (
              <span
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-400 ring-2 ring-white dark:ring-slate-800"
                aria-label={t("{n} hari terlalu padat", { n: overDays })}
              />
            )}
          </button>
        ))}
      </div>

      {tab === "list" ? (
        <>
          <QuickAddBar cats={cats} onSave={add} onManageCats={() => setCatOpen(true)} />

          <section className="mt-8 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <Icon
                  d={ICONS.search}
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("Cari task atau kategori…")}
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-200/50 dark:border-white/10 dark:bg-slate-800 dark:focus:ring-orange-400/20"
                />
              </label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                aria-label={t("Urutkan")}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-orange-300 dark:border-white/10 dark:bg-slate-800"
              >
                <option value="smart">{t("Prioritas Cerdas (Default)")}</option>
                <option value="deadline">{t("Deadline Terdekat")}</option>
                <option value="urgency">{t("Urgensi Tertinggi")}</option>
                <option value="newest">{t("Terbaru")}</option>
              </select>
            </div>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${filter === f.id ? "bg-fox-espresso text-white shadow dark:bg-orange-300 dark:text-fox-black" : "bg-white text-slate-600 ring-1 ring-stone-200 hover:ring-stone-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-white/10"}`}
                >
                  {f.label} <span className="ml-1 opacity-60">{f.count}</span>
                </button>
              ))}
            </div>
            <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              <button
                onClick={() => setCatFilter("all")}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${catFilter === "all" ? "bg-white text-fox-black shadow-sm dark:bg-white/20 dark:text-white" : "text-slate-500 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-white/10"}`}
              >
                {t("Semua kategori")}
              </button>
              {cats.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setCatFilter(c.name)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${catFilter === c.name ? COLORS[c.color].badge + " ring-2 ring-current" : "text-slate-500 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-white/10"}`}
                >
                  #{t(c.name)}
                </button>
              ))}
              <button
                onClick={() => setCatOpen(true)}
                className="shrink-0 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-semibold text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-white/20"
              >
                {t("+ Kelola")}
              </button>
            </div>
          </section>

          <section className="mt-5 space-y-2.5" key={filter + sort + catFilter}>
            {visible.map((x, i) => (
              <TaskCard
                key={x.id}
                task={x}
                cats={cats}
                now={now}
                i={i}
                pinned={todayItems.some((i) => i.task.id === x.id && !i.sub)}
                canPin
                onPin={() => {
                  const it = todayItems.find((i) => i.task.id === x.id && !i.sub);
                  if (it) pushTomorrow(it);
                  else addTaskToday(x.id);
                }}
                onOpen={() => openDetail(x.id)}
                onToggle={() => requestToggle(x.id)}
                onDelete={() => remove(x.id)}
              />
            ))}
            {visible.length === 0 && (
              <EmptyState
                filter={filter}
                searching={!!query || catFilter !== "all"}
                total={tasks.length}
              />
            )}
          </section>

          {hasSamples && (
            <div className="mt-10 flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 sm:flex-row sm:items-center dark:border-white/15 dark:text-slate-400">
              <span>{t("Ini data contoh. Siap mulai dari nol?")}</span>
              <button
                onClick={() => setTasks((ts) => ts.filter((x) => !x.sample))}
                className="shrink-0 rounded-xl bg-white px-3 py-1.5 font-semibold text-slate-700 shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/10"
              >
                {t("Hapus Semua Contoh")}
              </button>
            </div>
          )}
          {!hasSamples && tasks.length === 0 && (
            <div className="mt-6 text-center">
              <button
                onClick={() => setTasks(seed(lang))}
                className="text-sm font-semibold text-orange-500 hover:underline"
              >
                {t("Muat contoh data")}
              </button>
            </div>
          )}
        </>
      ) : (
        <WeekView
          week={week}
          capHours={capHours}
          now={now}
          cats={cats}
          fmtH={fmtH}
          onOpen={openDetail}
          onPlan={planGuarded}
          onAskAi={askAi}
        />
      )}

      <TaskDetailDrawer
        task={detail}
        cats={cats}
        now={now}
        onClose={() => setDetailId(null)}
        onChange={(fn) => detail && patch(detail.id, fn)}
        onToggle={() => detail && requestToggle(detail.id)}
        onCelebrate={() => celebrate("Semua sub-task tuntas!")}
        onDelete={() => detail && remove(detail.id)}
        onManageCats={() => setCatOpen(true)}
      />
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          cats={cats}
          tasks={tasks}
          onAddCat={(c) => setCats((x) => [...x, c])}
          onDeleteCat={deleteCat}
          ctl={ctl}
          hasSamples={hasSamples}
          onClearSamples={() => setTasks((ts) => ts.filter((x) => !x.sample))}
          onExport={exportData}
          onImport={importData}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {catOpen && (
        <CategoryModal
          cats={cats}
          tasks={tasks}
          onClose={() => setCatOpen(false)}
          onAdd={(c) => setCats((x) => [...x, c])}
          onDelete={deleteCat}
        />
      )}
      {guard && (
        <OverloadGuard
          guard={guard}
          capHours={capHours}
          fmtH={fmtH}
          onKeep={guardKeep}
          onAccept={guardAccept}
        />
      )}
      {warnTask && (
        <SubtaskWarningModal
          task={warnTask}
          onClose={() => setWarnId(null)}
          onReview={() => {
            const id = warnTask.id;
            setWarnId(null);
            openDetail(id);
          }}
          onCompleteAll={() => completeAll(warnTask.id)}
        />
      )}
      {burst && <Celebration key={burst.id} msg={burst.msg} />}
      <AssistantDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        tasks={tasks}
        chat={chat}
        setChat={setChat}
        onApply={applyAction}
        focusCtx={focusCtx}
        autoPrompt={aiPrompt}
        onPromptDone={() => setAiPrompt(null)}
        taskTitle={(id) => tasks.find((x) => x.id === id)?.title ?? "task"}
        cats={cats}
        onDraftChange={updateDraft}
        onDraftSave={saveDraft}
        onDraftDismiss={dismissDraft}
        onOpenTask={openDetail}
      />
    </main>
  );
}
