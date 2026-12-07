import type { Lang, PlanItem, Subtask, Task, WeekDay } from "../lib";
import { dateKey, HOUR } from "./common";
import { effUrgency, prefs, priorityScore } from "./priority";

export type Horizon = "near" | "mid" | "far" | "none";
export type Level = "light" | "moderate" | "heavy";

const startOfDay = (date: Date) => {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized.getTime();
};
const addDays = (date: Date, count: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
};
const locale = (lang: Lang) => (lang === "en" ? "en-US" : "id-ID");
const left = (task: Task) =>
  task.subtasks.filter((subtask) => !subtask.done).length;

export const estMin = (task: Task) => 45 + left(task) * 40;
const daysUntil = (task: Task, now: number) =>
  Math.round(
    (startOfDay(new Date(task.deadline!)) -
      startOfDay(new Date(now))) /
      86400000,
  );

export function horizonOf(task: Task, now: number): Horizon {
  if (!task.deadline) return "none";
  const days = daysUntil(task, now);
  const nearDays = prefs.nearDays;
  if (
    new Date(task.deadline).getTime() - now < nearDays * 24 * HOUR ||
    days <= nearDays - 1
  ) {
    return "near";
  }
  return days <= Math.max(4, nearDays) ? "mid" : "far";
}

export function workload(tasks: Task[], now: number) {
  const active = tasks.filter((task) => !task.done);
  const near = active.filter((task) => horizonOf(task, now) === "near");
  const minutes = near.reduce((total, task) => total + estMin(task), 0);
  const nearUrgent = near.filter(
    (task) => effUrgency(task, now).level === "urgent",
  ).length;
  const level: Level =
    minutes >= 480 || nearUrgent >= 3 || near.length >= 5
      ? "heavy"
      : minutes >= 270 || near.length >= 3
        ? "moderate"
        : "light";
  return {
    active: active.length,
    urgent: active.filter(
      (task) => effUrgency(task, now).level === "urgent",
    ).length,
    near,
    nearHours: minutes / 60,
    subsLeft: active.reduce((total, task) => total + left(task), 0),
    level,
  };
}

function aiRank(tasks: Task[], now: number) {
  const active = tasks.filter((task) => !task.done);
  const hasClose = active.some((task) =>
    ["near", "mid"].includes(horizonOf(task, now)),
  );
  const adjusted = (task: Task) =>
    priorityScore(task, now) -
    (hasClose && ["far", "none"].includes(horizonOf(task, now)) ? 30 : 0);
  return active.sort((a, b) => adjusted(b) - adjusted(a));
}

export function suggestFocus(tasks: Task[], now: number, capHours: number) {
  const ranked = aiRank([...tasks], now);
  const close = ranked.filter((task) =>
    ["near", "mid"].includes(horizonOf(task, now)),
  );
  const pool = close.length ? close : ranked;
  const capMinutes = capHours * 60;
  const picked: Task[] = [];
  let totalMinutes = 0;
  for (const task of pool) {
    if (picked.length >= prefs.focusSlots) break;
    const minutes = estMin(task);
    if (picked.length && totalMinutes + minutes > capMinutes) continue;
    picked.push(task);
    totalMinutes += minutes;
  }
  return {
    tasks: picked,
    ids: picked.map((task) => task.id),
    totalMin: totalMinutes,
    skipped: pool.filter((task) => !picked.includes(task)),
  };
}

export function assessFocus(tasks: Task[], capHours: number, now: number) {
  const totalMin = tasks.reduce((total, task) => total + estMin(task), 0);
  const capMin = capHours * 60;
  const nearUrgent = tasks.filter(
    (task) =>
      effUrgency(task, now).level === "urgent" &&
      horizonOf(task, now) === "near",
  ).length;
  const reasons: ("cap" | "pileup")[] = [];
  if (totalMin > capMin) reasons.push("cap");
  if (nearUrgent >= 3) reasons.push("pileup");
  return { totalMin, capMin, nearUrgent, reasons, over: reasons.length > 0 };
}

export function trimFocus(tasks: Task[], capHours: number, now: number) {
  const keep = [...tasks];
  const moved: Task[] = [];
  while (keep.length > 1 && assessFocus(keep, capHours, now).over) {
    let worst = 0;
    keep.forEach((task, index) => {
      if (priorityScore(task, now) < priorityScore(keep[worst], now)) {
        worst = index;
      }
    });
    moved.push(keep.splice(worst, 1)[0]);
  }
  const remaining: Task[] = [];
  for (const task of [...moved].sort(
    (a, b) => priorityScore(b, now) - priorityScore(a, now),
  )) {
    if (!assessFocus([...keep, task], capHours, now).over) keep.push(task);
    else remaining.push(task);
  }
  const keptIds = new Set(keep.map((task) => task.id));
  return { keep: tasks.filter((task) => keptIds.has(task.id)), moved: remaining };
}

const SUB_MIN = 40;
const planMins = (task: Task) =>
  45 +
  SUB_MIN *
    task.subtasks.filter((subtask) => !subtask.done && !subtask.plannedDate)
      .length;
const dayOver = (minutes: number, urgentNear: number, capHours: number) => {
  const reasons: ("cap" | "pileup")[] = [];
  if (minutes > capHours * 60) reasons.push("cap");
  if (urgentNear >= 3) reasons.push("pileup");
  return reasons;
};
const urgentNearOf = (items: PlanItem[], now: number) =>
  items.filter(
    (item) =>
      effUrgency(item.task, now).level === "urgent" &&
      horizonOf(item.task, now) === "near",
  ).length;

export const planItemOf = (
  task: Task,
  subtask: Subtask | undefined,
  date: string,
): PlanItem => ({
  key: subtask ? `${task.id}:${subtask.id}` : task.id,
  task,
  sub: subtask,
  mins: subtask ? SUB_MIN : planMins(task),
  date,
  carried: false,
});

export function assessDay(items: PlanItem[], capHours: number, now: number) {
  const totalMin = items.reduce((total, item) => total + item.mins, 0);
  const nearUrgent = urgentNearOf(items, now);
  const reasons = dayOver(totalMin, nearUrgent, capHours);
  return {
    totalMin,
    capMin: capHours * 60,
    nearUrgent,
    reasons,
    over: reasons.length > 0,
  };
}

export function trimDay(
  items: PlanItem[],
  capHours: number,
  now: number,
  dayKey: string,
) {
  const keep = [...items];
  const moved: PlanItem[] = [];
  const movable = (item: PlanItem) => {
    const deadline = item.task.deadline
      ? dateKey(new Date(item.task.deadline))
      : null;
    return !deadline || deadline > dayKey;
  };
  while (keep.length > 1 && assessDay(keep, capHours, now).over) {
    const candidates = keep.filter(movable);
    if (!candidates.length) break;
    const worst = candidates.reduce((a, b) =>
      priorityScore(a.task, now) <= priorityScore(b.task, now) ? a : b,
    );
    keep.splice(keep.indexOf(worst), 1);
    moved.push(worst);
  }
  const remaining: PlanItem[] = [];
  for (const item of [...moved].sort(
    (a, b) => priorityScore(b.task, now) - priorityScore(a.task, now),
  )) {
    if (!assessDay([...keep, item], capHours, now).over) keep.push(item);
    else remaining.push(item);
  }
  return {
    keep: items.filter((item) => keep.includes(item)),
    moved: remaining,
  };
}

export function buildWeek(tasks: Task[], now: number, capHours: number) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const starts = Array.from({ length: 7 }, (_, index) =>
    addDays(today, index),
  );
  const keys = starts.map(dateKey);
  const active = tasks.filter((task) => !task.done);
  const buckets: PlanItem[][] = keys.map(() => []);
  const later: PlanItem[] = [];
  const unscheduled: Task[] = [];
  const place = (item: PlanItem) => {
    if (item.date > keys[6]) later.push(item);
    else {
      const index = Math.max(0, keys.indexOf(item.date));
      buckets[index].push({ ...item, carried: item.date < keys[0] });
    }
  };
  for (const task of active) {
    const plannedSubtasks = task.subtasks.filter(
      (subtask) => !subtask.done && subtask.plannedDate,
    );
    if (task.plannedDate) {
      place({
        key: task.id,
        task,
        mins: planMins(task),
        date: task.plannedDate,
        carried: false,
      });
    }
    for (const subtask of plannedSubtasks) {
      place({
        key: `${task.id}:${subtask.id}`,
        task,
        sub: subtask,
        mins: SUB_MIN,
        date: subtask.plannedDate!,
        carried: false,
      });
    }
    if (!task.plannedDate && !plannedSubtasks.length) {
      unscheduled.push(task);
    }
  }
  const days: WeekDay[] = starts.map((start, index) => {
    const items = buckets[index].sort(
      (a, b) => priorityScore(b.task, now) - priorityScore(a.task, now),
    );
    const mins = items.reduce((total, item) => total + item.mins, 0);
    const reasons = dayOver(mins, urgentNearOf(items, now), capHours);
    return {
      i: index,
      start,
      key: keys[index],
      items,
      mins,
      over: reasons.length > 0,
      reasons,
    };
  });
  unscheduled.sort(
    (a, b) =>
      (a.deadline ?? "9").localeCompare(b.deadline ?? "9") ||
      priorityScore(b, now) - priorityScore(a, now),
  );
  later.sort((a, b) => a.date.localeCompare(b.date));
  return { days, unscheduled, later };
}

export function dayLabel(start: Date, index: number, lang: Lang) {
  if (index === 0) return lang === "en" ? "Today" : "Hari Ini";
  if (index === 1) return lang === "en" ? "Tomorrow" : "Besok";
  return start.toLocaleDateString(locale(lang), {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

const deadlineKey = (task: Task) =>
  task.deadline ? dateKey(new Date(task.deadline)) : null;
type PlanMove = {
  item: PlanItem;
  from: number;
  to: number;
  plannedDate: string;
};

export function planSpread(tasks: Task[], now: number, capHours: number) {
  const week = buildWeek(tasks, now, capHours);
  const lists = week.days.map((day) => [...day.items]);
  const minutesOf = (items: PlanItem[]) =>
    items.reduce((total, item) => total + item.mins, 0);
  const isOver = (items: PlanItem[]) =>
    dayOver(minutesOf(items), urgentNearOf(items, now), capHours).length > 0;
  const moves: PlanMove[] = [];
  week.days.forEach((_, index) => {
    let guard = 0;
    while (isOver(lists[index]) && lists[index].length > 1 && guard++ < 12) {
      const flexible = lists[index].filter(
        (item) => effUrgency(item.task, now).level !== "urgent",
      );
      const pool = flexible.length ? flexible : lists[index];
      const item = pool.reduce((a, b) =>
        priorityScore(a.task, now) <= priorityScore(b.task, now) ? a : b,
      );
      const deadline = deadlineKey(item.task);
      let destination = -1;
      let nearestDistance = 99;
      for (let candidate = 0; candidate < 7; candidate++) {
        if (
          candidate === index ||
          (deadline && week.days[candidate].key > deadline)
        ) {
          continue;
        }
        const distance = Math.abs(candidate - index);
        if (
          distance < nearestDistance &&
          !isOver([...lists[candidate], item])
        ) {
          destination = candidate;
          nearestDistance = distance;
        }
      }
      if (destination < 0) break;
      lists[index].splice(lists[index].indexOf(item), 1);
      lists[destination].push(item);
      moves.push({
        item,
        from: index,
        to: destination,
        plannedDate: week.days[destination].key,
      });
    }
  });
  return {
    moves,
    wk: week,
    remainingOver: lists
      .map((items, index) => (isOver(items) ? index : -1))
      .filter((index) => index >= 0),
  };
}

export function autoSchedule(tasks: Task[], now: number, capHours: number) {
  const week = buildWeek(tasks, now, capHours);
  const load = week.days.map((day) => day.mins);
  const moves: {
    task: Task;
    plannedDate: string;
    to: number;
    over: boolean;
  }[] = [];
  const leftUnscheduled: Task[] = [];
  for (const task of week.unscheduled) {
    const deadline = deadlineKey(task);
    if (!deadline) {
      leftUnscheduled.push(task);
      continue;
    }
    if (deadline > week.days[6].key) {
      moves.push({ task, plannedDate: deadline, to: 7, over: false });
      continue;
    }
    const found = week.days.findIndex((day) => day.key >= deadline);
    const last = Math.max(0, found);
    const end = week.days[last].key >= deadline ? last : 6;
    let best = 0;
    for (let index = 0; index <= end; index++) {
      if (load[index] < load[best]) best = index;
    }
    load[best] += planMins(task);
    moves.push({
      task,
      plannedDate: week.days[best].key,
      to: best,
      over: load[best] > capHours * 60,
    });
  }
  return { moves, wk: week, left: leftUnscheduled };
}
