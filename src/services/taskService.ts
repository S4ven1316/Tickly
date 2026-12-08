import type { CatDef, Task } from "../lib";
import { requireSupabase } from "../lib/supabaseClient";
import { saveCategories } from "./settingsService";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type CategoryRef = { id: string; name: string };
type TaskRow = {
  id: string;
  title: string;
  deadline: string | null;
  urgency: string;
  category_id: string | null;
  notes: string | null;
  planned_date: string | null;
  is_completed: boolean;
  created_at: string;
  completed_at: string | null;
  focus_order: number | null;
};
type SubtaskRow = {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  planned_date: string | null;
};
const stableUuid = (value: string) => {
  let a = 2166136261;
  let b = 2246822519;
  for (let i = 0; i < value.length; i++) {
    a = Math.imul(a ^ value.charCodeAt(i), 16777619);
    b = Math.imul(b ^ value.charCodeAt(i), 3266489917);
  }
  const hex = `${(a >>> 0).toString(16).padStart(8, "0")}${(b >>> 0).toString(16).padStart(8, "0")}${((a ^ b) >>> 0).toString(16).padStart(8, "0")}${(Math.imul(a, b) >>> 0).toString(16).padStart(8, "0")}`;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${((parseInt(hex[16], 16) & 3) | 8).toString(16)}${hex.slice(17, 20)}-${hex.slice(20)}`;
};

export function normalizeCloudTaskIds(tasks: Task[]) {
  const ids = new Map<string, string>();
  const normalized = tasks.map((task) => {
    const id = UUID.test(task.id) ? task.id : stableUuid(`task:${task.id}`);
    ids.set(task.id, id);
    return {
      ...task,
      id,
      subtasks: task.subtasks.map((subtask) => ({
        ...subtask,
        id: UUID.test(subtask.id) ? subtask.id : stableUuid(`subtask:${task.id}:${subtask.id}`),
      })),
    };
  });
  return { tasks: normalized, idMap: ids };
}

const dbUrgency = (urgency: Task["urgency"]) =>
  urgency === "urgent" ? "urgent" : urgency === "santai" ? "low" : "medium";
const appUrgency = (urgency: string): Task["urgency"] =>
  urgency === "urgent" ? "urgent" : urgency === "low" ? "santai" : "sedang";

export async function loadTasks(userId: string): Promise<Task[]> {
  const client = requireSupabase();
  const [{ data: taskRows, error: taskError }, { data: categories, error: categoryError }] =
    await Promise.all([
      client.from("tasks").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      client.from("categories").select("id,name").eq("user_id", userId),
    ]);
  if (taskError) throw taskError;
  if (categoryError) throw categoryError;
  const rows = (taskRows ?? []) as TaskRow[];
  const categoryRefs = (categories ?? []) as CategoryRef[];
  const categoryNames = new Map(categoryRefs.map((category) => [category.id, category.name]));
  const taskIds = rows.map((task) => task.id);
  let subtasks: SubtaskRow[] = [];
  if (taskIds.length) {
    const { data, error } = await client.from("subtasks").select("*").in("task_id", taskIds).eq("user_id", userId).order("sort_order");
    if (error) throw error;
    subtasks = (data ?? []) as SubtaskRow[];
  }
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    deadline: row.deadline,
    urgency: appUrgency(row.urgency),
    category: row.category_id ? categoryNames.get(row.category_id) ?? null : null,
    note: row.notes ?? "",
    subtasks: subtasks.filter((subtask) => subtask.task_id === row.id).map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      done: subtask.is_completed,
      plannedDate: subtask.planned_date ?? undefined,
    })),
    plannedDate: row.planned_date ?? undefined,
    done: row.is_completed,
    createdAt: new Date(row.created_at).getTime(),
    completedAt: row.completed_at ? new Date(row.completed_at).getTime() : undefined,
    focusOrder: row.focus_order,
  }));
}

export async function saveTasks(userId: string, tasks: Task[], categories: CatDef[], focusIds: string[]) {
  const client = requireSupabase();
  await saveCategories(userId, categories);
  const { data: categoryData, error: categoryError } = await client
    .from("categories")
    .select("id,name")
    .eq("user_id", userId);
  if (categoryError) throw categoryError;
  const categoryIds = new Map(((categoryData ?? []) as CategoryRef[]).map((category) => [category.name, category.id]));
  const normalized = normalizeCloudTaskIds(tasks).tasks;
  const taskRows = normalized.map((task) => ({
    id: task.id,
    user_id: userId,
    title: task.title,
    notes: task.note,
    category_id: task.category ? categoryIds.get(task.category) ?? null : null,
    urgency: dbUrgency(task.urgency),
    manual_urgency_override: false,
    effort: "medium",
    deadline: task.deadline,
    planned_date: task.plannedDate ?? null,
    focus_order: focusIds.indexOf(task.id) < 0 ? null : focusIds.indexOf(task.id),
    is_completed: task.done,
    completed_at: task.completedAt ? new Date(task.completedAt).toISOString() : null,
    created_at: new Date(task.createdAt).toISOString(),
  }));
  if (taskRows.length) {
    const { error } = await client.from("tasks").upsert(taskRows);
    if (error) throw error;
  }
  const currentIds = taskRows.map((task) => task.id);
  const { data: storedTasks, error: storedError } = await client.from("tasks").select("id").eq("user_id", userId);
  if (storedError) throw storedError;
  const staleIds = ((storedTasks ?? []) as Array<{ id: string }>).map((task) => task.id).filter((id) => !currentIds.includes(id));
  if (staleIds.length) {
    const { error } = await client.from("tasks").delete().eq("user_id", userId).in("id", staleIds);
    if (error) throw error;
  }
  const subtaskRows = normalized.flatMap((task) => task.subtasks.map((subtask, index) => ({
    id: subtask.id,
    task_id: task.id,
    user_id: userId,
    title: subtask.title,
    is_completed: subtask.done,
    sort_order: index,
    planned_date: subtask.plannedDate ?? null,
  })));
  if (subtaskRows.length) {
    const { error } = await client.from("subtasks").upsert(subtaskRows);
    if (error) throw error;
  }
  const { data: storedSubtasks, error: subtaskError } = await client
    .from("subtasks").select("id").eq("user_id", userId);
  if (subtaskError) throw subtaskError;
  const currentSubtaskIds = new Set(subtaskRows.map((subtask) => subtask.id));
  const staleSubtaskIds = ((storedSubtasks ?? []) as Array<{ id: string }>).map((subtask) => subtask.id).filter((id) => !currentSubtaskIds.has(id));
  if (staleSubtaskIds.length) {
    const { error } = await client.from("subtasks").delete().eq("user_id", userId).in("id", staleSubtaskIds);
    if (error) throw error;
  }
  return normalized;
}

export async function updatePlannedDate(taskId: string, plannedDate: string | null) {
  const { error } = await requireSupabase().from("tasks").update({ planned_date: plannedDate }).eq("id", taskId);
  if (error) throw error;
}

export async function updateFocusOrder(userId: string, taskIds: string[]) {
  const client = requireSupabase();
  await Promise.all(taskIds.map(async (id, index) => {
    const { error } = await client.from("tasks").update({ focus_order: index }).eq("id", id).eq("user_id", userId);
    if (error) throw error;
  }));
}

export async function persistAiTasks(userId: string, tasks: Task[], categories: CatDef[]) {
  return saveTasks(userId, tasks, categories, []);
}
