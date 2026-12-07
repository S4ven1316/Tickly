import type { Task, Urgency } from "../lib";
import { HOUR } from "./common";

export const WEIGHT: Record<Urgency, number> = {
  urgent: 100,
  sedang: 60,
  santai: 30,
};

export const prefs = { nearDays: 2, autoEscalate: true, focusSlots: 3 };
const ORDER: Urgency[] = ["santai", "sedang", "urgent"];

export function effUrgency(
  task: Task,
  now: number,
): { level: Urgency; escalated: boolean } {
  if (!prefs.autoEscalate || !task.deadline || task.done) {
    return { level: task.urgency, escalated: false };
  }
  const remaining = new Date(task.deadline).getTime() - now;
  const steps =
    remaining < 24 * HOUR
      ? 2
      : remaining < prefs.nearDays * 24 * HOUR
        ? 1
        : 0;
  const level = ORDER[Math.min(2, ORDER.indexOf(task.urgency) + steps)];
  return { level, escalated: level !== task.urgency };
}

export function priorityScore(task: Task, now = Date.now()) {
  let deadlinePoints = 0;
  if (task.deadline) {
    const hours = (new Date(task.deadline).getTime() - now) / HOUR;
    deadlinePoints =
      hours <= 0 ? 100 : Math.max(0, 100 - (hours / 168) * 100);
  }
  return WEIGHT[effUrgency(task, now).level] + deadlinePoints;
}

export function isMepet(task: Task, now: number) {
  return (
    !task.done &&
    !!task.deadline &&
    new Date(task.deadline).getTime() - now < prefs.nearDays * 24 * HOUR
  );
}
