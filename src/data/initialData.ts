import type { CatDef, Category, Lang, Subtask, Task, Urgency } from "../lib";
import { dateKey, HOUR, uid } from "../utils/common";

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export const DEFAULT_CATEGORIES: CatDef[] = [
  { name: "Kuliah", color: "sky" },
  { name: "Project", color: "violet" },
  { name: "Dev", color: "indigo" },
  { name: "Organisasi", color: "pink" },
  { name: "Personal", color: "yellow" },
];

export function seed(lang: Lang = "id"): Task[] {
  const L = (id: string, en: string) => (lang === "en" ? en : id);
  const now = Date.now();
  const sub = (...t: [string, boolean?][]): Subtask[] => t.map(([title, done]) => ({ id: uid(), title, done: !!done }));
  const mk = (i: number, title: string, h: number, urgency: Urgency, category: Category, note = "", subtasks: Subtask[] = [], plan?: number): Task => ({
    id: `sample-${i}`, title, deadline: new Date(now + h * HOUR).toISOString(), urgency, category, note, subtasks, done: false, createdAt: now - i * 1000, sample: true,
    plannedDate: plan === undefined ? undefined : dateKey(addDays(new Date(now), plan)),
  });
  return [
    mk(1, L("Tugas CB", "CB Assignment"), 20, "urgent", "Kuliah", L("Kelompok 3, kumpul via LMS.", "Group 3, submit via LMS."),
      sub([L("Buat Bab 1", "Write Chapter 1"), true], [L("Kerjain Bab 2", "Work on Chapter 2")], [L("Review & Format", "Review & Format")]), 0),
    mk(2, "Refactor Auth API", 30, "urgent", "Dev", L("Pisahkan token refresh ke service tersendiri.", "Move token refresh into its own service."),
      sub([L("Audit endpoint lama", "Audit old endpoints"), true], [L("Pindahkan logic ke service", "Move logic into service")], [L("Update unit test", "Update unit tests")]), 0),
    mk(3, L("Laporan Rapat Himpunan", "Student Council Meeting Report"), 72, "sedang", "Organisasi", "", [], 2),
    mk(4, L("Review Pull Request Sprint 12", "Review Sprint 12 Pull Requests"), 50, "sedang", "Project", L("Fokus ke modul pembayaran.", "Focus on the payments module."), [], 1),
    mk(5, L("Baca paper Machine Learning", "Read Machine Learning paper"), 24 * 6, "santai", "Personal"),
  ];
}
