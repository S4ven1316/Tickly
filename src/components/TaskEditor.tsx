import { useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import { dateKey, effUrgency, inDays, subProgress, timeStatus, toLocalInput, uid } from "../lib";
import type { CatDef, Category, Task, Urgency } from "../lib";
import { COLORS, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";
import { useI18n } from "../i18n";
import { LABEL } from "./shared";
import { useEsc } from "../hooks/useEsc";

export function Celebration({ msg }: { msg: string }) {
  const { t } = useI18n();
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 30 + Math.random() * 0.4;
        const dist = 90 + Math.random() * 150;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist + 70,
          rot: (Math.random() - 0.5) * 720,
          color: CONFETTI[i % CONFETTI.length],
          round: i % 3 === 0,
          delay: Math.random() * 80,
        };
      }),
    [],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-80" aria-live="polite">
      <div className="absolute left-1/2 top-[42%]">
        {pieces.map((p, i) => (
          <span
            key={i}
            className={`anim-confetti absolute h-2.5 w-2.5 ${p.round ? "rounded-full" : "rounded-[3px]"}`}
            style={{
              background: p.color,
              animationDelay: `${p.delay}ms`,
              ["--dx" as string]: `${p.dx}px`,
              ["--dy" as string]: `${p.dy}px`,
              ["--rot" as string]: `${p.rot}deg`,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-24 flex justify-center px-4">
        <div className="anim-pop flex items-center gap-2.5 rounded-2xl bg-fox-espresso py-2 pl-2.5 pr-4 text-sm font-bold text-white shadow-xl">
          <FoxFace mood="cheer" className="h-8 w-8 text-orange-400" accent="#26130A" />
          {t(msg)}
        </div>
      </div>
    </div>
  );
}

export function CatPicker({
  cats,
  value,
  onChange,
  onManage,
}: {
  cats: CatDef[];
  value: Category | null;
  onChange: (c: Category | null) => void;
  onManage?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-1.5">
      {cats.map((c) => (
        <button
          type="button"
          key={c.name}
          onClick={() => onChange(value === c.name ? null : c.name)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${value === c.name ? COLORS[c.color].badge + " ring-2 ring-current" : "bg-stone-100 text-slate-500 hover:bg-stone-200 dark:bg-white/10 dark:text-slate-400"}`}
        >
          {t(c.name)}
        </button>
      ))}
      {onManage && (
        <button
          type="button"
          onClick={onManage}
          className="rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-semibold text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-white/20"
        >
          {t("+ Baru")}
        </button>
      )}
    </div>
  );
}

export function UrgencyPicker({
  value,
  onChange,
}: {
  value: Urgency;
  onChange: (u: Urgency) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {(Object.keys(URGENCY) as Urgency[]).map((k) => (
        <button
          type="button"
          key={k}
          onClick={() => onChange(k)}
          aria-pressed={value === k}
          className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-sm font-semibold transition ${value === k ? URGENCY[k].chip + " scale-[1.03]" : "border-stone-200 text-slate-500 hover:bg-stone-50 dark:border-white/10 dark:hover:bg-white/5"}`}
        >
          <span className={`h-2 w-2 rounded-full ${URGENCY[k].dot}`} />
          {t(URGENCY[k].label)}
        </button>
      ))}
    </div>
  );
}

export function DeadlinePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useI18n();
  const quick = [
    { l: "Hari Ini", v: inDays(0) },
    { l: "Besok", v: inDays(1) },
    { l: "3 Hari Lagi", v: inDays(3) },
  ];
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {quick.map((q) => (
          <button
            type="button"
            key={q.l}
            onClick={() => onChange(q.v)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${value.slice(0, 10) === q.v.slice(0, 10) ? "bg-fox-espresso text-white dark:bg-orange-300 dark:text-fox-black" : "bg-stone-100 text-slate-600 hover:bg-stone-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15"}`}
          >
            {t(q.l)}
          </button>
        ))}
      </div>
      <input
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-stone-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-orange-300 dark:border-white/10 dark:scheme-dark"
      />
    </div>
  );
}

export function TaskForm({
  cats,
  onSave,
  onManageCats,
}: {
  cats: CatDef[];
  onSave: (t: Task) => void;
  onManageCats: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [urgency, setUrgency] = useState<Urgency>("sedang");
  const [category, setCategory] = useState<Category | null>(null);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [subs, setSubs] = useState<{ id: string; title: string; done: boolean }[]>([]);
  const [showSubs, setShowSubs] = useState(false);
  const [subDraft, setSubDraft] = useState("");
  const [error, setError] = useState(false);

  const addSub = () => {
    const v = subDraft.trim();
    if (!v) return;
    setSubs((s) => [...s, { id: uid(), title: v, done: false }]);
    setSubDraft("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError(true);
    const pending = subDraft.trim();
    onSave({
      id: uid(),
      title: title.trim(),
      deadline: deadline ? new Date(deadline).toISOString() : null,
      urgency,
      category,
      note: note.trim(),
      subtasks: pending ? [...subs, { id: uid(), title: pending, done: false }] : subs,
      done: false,
      createdAt: Date.now(),
    });
    setTitle("");
    setDeadline("");
    setUrgency("sedang");
    setCategory(null);
    setNote("");
    setShowNote(false);
    setSubs([]);
    setSubDraft("");
    setShowSubs(false);
  };

  return (
    <form
      onSubmit={submit}
      className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-800 sm:p-5"
    >
      <input
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          setError(false);
        }}
        placeholder={t("Apa yang mau dikerjakan? mis. Refactor Auth API")}
        className={`w-full bg-transparent text-lg font-semibold outline-none placeholder:font-medium placeholder:text-slate-400 ${error ? "placeholder:text-rose-400" : ""}`}
      />
      {error && (
        <p className="mt-1 text-xs font-medium text-rose-500">{t("Nama task wajib diisi ya.")}</p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className={`${LABEL} mb-2`}>{t("Deadline")}</p>
          <DeadlinePicker value={deadline} onChange={setDeadline} />
        </div>
        <div>
          <p className={`${LABEL} mb-2`}>{t("Urgensi")}</p>
          <UrgencyPicker value={urgency} onChange={setUrgency} />
          <p className={`${LABEL} mb-2 mt-4`}>{t("Kategori")}</p>
          <CatPicker cats={cats} value={category} onChange={setCategory} onManage={onManageCats} />
        </div>
      </div>

      {showSubs && (
        <div className="anim-pop mt-4">
          <p className={LABEL}>{t("Sub-task")}</p>
          <ul className="mt-2 space-y-1">
            {subs.map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-1.5 text-sm dark:bg-white/5"
              >
                <span className="flex-1">{s.title}</span>
                <button
                  type="button"
                  onClick={() => setSubs((x) => x.filter((y) => y.id !== s.id))}
                  aria-label={t("Hapus sub-task")}
                  className="text-slate-300 hover:text-rose-500"
                >
                  <Icon d={ICONS.x} className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input
              value={subDraft}
              onChange={(e) => setSubDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSub();
                }
              }}
              placeholder={t("mis. Buat Bab 1 (Enter untuk tambah)")}
              className="flex-1 rounded-xl border border-stone-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-orange-300 dark:border-white/10"
            />
            <button
              type="button"
              onClick={addSub}
              className="rounded-xl bg-stone-100 px-4 text-sm font-bold text-slate-600 hover:bg-stone-200 dark:bg-white/10 dark:text-slate-200"
            >
              {t("Tambah")}
            </button>
          </div>
        </div>
      )}
      {showNote && (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder={t("Catatan singkat…")}
          className="anim-pop mt-4 w-full resize-none rounded-xl border border-stone-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-orange-300 dark:border-white/10"
        />
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-4 text-sm font-semibold text-slate-400">
          <button
            type="button"
            onClick={() => setShowSubs((s) => !s)}
            className="hover:text-slate-700 dark:hover:text-slate-200"
          >
            {showSubs ? t("− Sub-task") : t("+ Sub-task")}
          </button>
          <button
            type="button"
            onClick={() => setShowNote((s) => !s)}
            className="hover:text-slate-700 dark:hover:text-slate-200"
          >
            {showNote ? t("− Catatan") : t("+ Catatan")}
          </button>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-400 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-orange-300/50 transition hover:-translate-y-0.5 hover:bg-orange-500 active:translate-y-0 dark:shadow-none"
        >
          <Icon d={ICONS.plus} /> {t("Tambah")}
        </button>
      </div>
    </form>
  );
}

export function DetailDrawer({
  task,
  cats,
  now,
  onClose,
  onChange,
  onToggle,
  onCelebrate,
  onDelete,
  onManageCats,
}: {
  task: Task | null;
  cats: CatDef[];
  now: number;
  onClose: () => void;
  onChange: (fn: (t: Task) => Task) => void;
  onToggle: () => void;
  onCelebrate: () => void;
  onDelete: () => void;
  onManageCats: () => void;
}) {
  const { t, lang } = useI18n();
  const last = useRef<Task | null>(null);
  if (task) last.current = task;
  const x = task ?? last.current;
  const open = !!task;
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    setConfirm(false);
  }, [task?.id]);
  useEsc(onClose, open);

  const st = x ? timeStatus(x.deadline, now, lang) : null;
  const sp = x ? subProgress(x) : { done: 0, total: 0 };
  const setSub = (sid: string, p: Partial<Task["subtasks"][number]>) => {
    // Selebrasi saat sub-task terakhir dicentang.
    if (x && p.done && x.subtasks.every((s) => (s.id === sid ? true : s.done))) onCelebrate();
    setSubRaw(sid, p);
  };
  const setSubRaw = (sid: string, p: Partial<Task["subtasks"][number]>) =>
    onChange((y) => ({
      ...y,
      subtasks: y.subtasks.map((s) => (s.id === sid ? { ...s, ...p } : s)),
    }));

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-stone-200 bg-canvas shadow-2xl transition-transform duration-300 ease-out dark:border-white/10 dark:bg-slate-900 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {x && st && (
          <>
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${x.done ? "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300" : TONE[st.tone]}`}
                >
                  {x.done ? t("Selesai") : st.label}
                </span>
                {x.sample && (
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
                    {t("Contoh")}
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label={t("Tutup")}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/60 dark:hover:bg-white/10"
              >
                <Icon d={ICONS.x} className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-6">
              <input
                value={x.title}
                onChange={(e) => onChange((y) => ({ ...y, title: e.target.value }))}
                onBlur={() =>
                  !x.title.trim() && onChange((y) => ({ ...y, title: t("Tanpa judul") }))
                }
                aria-label={t("Nama task")}
                className={`w-full bg-transparent text-2xl font-extrabold leading-tight outline-none ${x.done ? "text-slate-400 line-through decoration-sky-400" : ""}`}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className={`${LABEL} mb-2`}>{t("Urgensi")}</p>
                  <UrgencyPicker
                    value={x.urgency}
                    onChange={(u) => onChange((y) => ({ ...y, urgency: u }))}
                  />
                  {!x.done && effUrgency(x, now).escalated && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-500">
                      {t("Naik otomatis ke {level} karena deadline dekat.", {
                        level: t(URGENCY[effUrgency(x, now).level].label),
                      })}
                    </p>
                  )}
                </div>
                <div>
                  <p className={`${LABEL} mb-2`}>{t("Deadline")}</p>
                  <DeadlinePicker
                    value={x.deadline ? toLocalInput(new Date(x.deadline)) : ""}
                    onChange={(v) =>
                      onChange((y) => ({
                        ...y,
                        deadline: v ? new Date(v).toISOString() : null,
                      }))
                    }
                  />
                  {x.deadline && (
                    <button
                      onClick={() => onChange((y) => ({ ...y, deadline: null }))}
                      className="mt-1.5 text-xs font-semibold text-slate-400 hover:text-rose-500"
                    >
                      {t("Hapus deadline")}
                    </button>
                  )}
                </div>
              </div>
              <div>
                <p className={`${LABEL} mb-2`}>{t("Hari pengerjaan")}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 1, 2].map((n) => {
                    const k = dateKey(new Date(now + n * 86400000));
                    return (
                      <button
                        key={n}
                        onClick={() => onChange((y) => ({ ...y, plannedDate: k }))}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${x.plannedDate === k ? "bg-fox-espresso text-white dark:bg-orange-300 dark:text-fox-black" : "bg-stone-100 text-slate-600 hover:bg-stone-200 dark:bg-white/10 dark:text-slate-300"}`}
                      >
                        {n === 0 ? t("Hari Ini") : n === 1 ? t("Besok") : t("Lusa")}
                      </button>
                    );
                  })}
                  <input
                    type="date"
                    value={x.plannedDate ?? ""}
                    onChange={(e) =>
                      onChange((y) => ({
                        ...y,
                        plannedDate: e.target.value || undefined,
                      }))
                    }
                    className="rounded-xl border border-stone-200 bg-transparent px-2.5 py-1 text-xs outline-none focus:border-orange-300 dark:border-white/10 dark:scheme-dark"
                  />
                  {x.plannedDate && (
                    <button
                      onClick={() => onChange((y) => ({ ...y, plannedDate: undefined }))}
                      className="text-xs font-semibold text-slate-400 hover:text-rose-500"
                    >
                      {t("Batal jadwal")}
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-400">
                  {x.plannedDate
                    ? t("Mengubah hari pengerjaan tidak mengubah deadline.")
                    : t("Belum dijadwalkan. Pilih hari pengerjaan, deadline tetap sama.")}
                </p>
                {x.plannedDate && x.deadline && x.plannedDate > dateKey(new Date(x.deadline)) && (
                  <p className="mt-1 text-xs font-bold text-rose-500">
                    {t("Rencana setelah deadline")}
                  </p>
                )}
              </div>
              <div>
                <p className={`${LABEL} mb-2`}>{t("Kategori")}</p>
                <CatPicker
                  cats={cats}
                  value={x.category}
                  onChange={(c) => onChange((y) => ({ ...y, category: c }))}
                  onManage={onManageCats}
                />
              </div>
              <div>
                <p className={`${LABEL} mb-2`}>{t("Catatan")}</p>
                <textarea
                  value={x.note}
                  onChange={(e) => onChange((y) => ({ ...y, note: e.target.value }))}
                  rows={4}
                  placeholder={t("Tulis deskripsi atau catatan lengkap di sini…")}
                  className="w-full resize-y rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-200/50 dark:border-white/10 dark:bg-slate-800 dark:focus:ring-orange-400/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className={LABEL}>{t("Sub-task")}</p>
                  {sp.total > 0 && (
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {t("{done}/{total} selesai", {
                        done: sp.done,
                        total: sp.total,
                      })}
                    </span>
                  )}
                </div>
                {sp.total > 0 && (
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-sky-400 transition-all duration-500"
                      style={{ width: `${(sp.done / sp.total) * 100}%` }}
                    />
                  </div>
                )}
                <ul className="mt-3 space-y-1.5">
                  {x.subtasks.map((s) => (
                    <li
                      key={s.id}
                      className="group/sub flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-slate-800"
                    >
                      <button
                        onClick={() => setSub(s.id, { done: !s.done })}
                        aria-label={s.done ? t("Batalkan sub-task") : t("Selesaikan sub-task")}
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition ${s.done ? "anim-check border-sky-400 bg-sky-400 text-white" : "border-stone-300 text-transparent hover:border-sky-400 dark:border-slate-500"}`}
                      >
                        <Icon d={ICONS.check} className="h-3 w-3" />
                      </button>
                      <input
                        value={s.title}
                        onChange={(e) => setSub(s.id, { title: e.target.value })}
                        aria-label={t("Judul sub-task")}
                        className={`min-w-0 flex-1 bg-transparent text-sm outline-none ${s.done ? "text-slate-400 line-through" : ""}`}
                      />
                      <button
                        onClick={() =>
                          onChange((y) => ({
                            ...y,
                            subtasks: y.subtasks.filter((z) => z.id !== s.id),
                          }))
                        }
                        aria-label={t("Hapus sub-task")}
                        className="rounded p-1 text-slate-300 hover:text-rose-500 sm:opacity-0 sm:group-hover/sub:opacity-100"
                      >
                        <Icon d={ICONS.trash} className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                  {x.subtasks.length === 0 && (
                    <li className="rounded-xl border border-dashed border-slate-300 px-3 py-4 text-center text-sm text-slate-400 dark:border-white/15">
                      {t("Belum ada sub-task. Pecah tugas jadi langkah kecil yuk.")}
                    </li>
                  )}
                </ul>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = draft.trim();
                    if (v) {
                      onChange((y) => ({
                        ...y,
                        subtasks: [...y.subtasks, { id: uid(), title: v, done: false }],
                      }));
                      setDraft("");
                    }
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t("Tambah sub-task…")}
                    className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-300 dark:border-white/10 dark:bg-slate-800"
                  />
                  <button className="rounded-xl bg-orange-400 px-4 text-sm font-bold text-white hover:bg-orange-500">
                    {t("Tambah")}
                  </button>
                </form>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone-200 p-4 dark:border-white/10">
              {confirm ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold">{t("Hapus task ini?")}</span>
                  <button
                    onClick={onDelete}
                    className="rounded-lg bg-rose-500 px-3 py-1.5 font-bold text-white"
                  >
                    {t("Ya, hapus")}
                  </button>
                  <button
                    onClick={() => setConfirm(false)}
                    className="rounded-lg px-2 py-1.5 font-semibold text-slate-500"
                  >
                    {t("Batal")}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirm(true)}
                  className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-400/15"
                >
                  <Icon d={ICONS.trash} /> {t("Hapus")}
                </button>
              )}
              <button
                onClick={onToggle}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${x.done ? "bg-white text-slate-700 hover:bg-stone-100 dark:bg-white/10 dark:text-slate-200" : "bg-orange-400 text-white hover:bg-orange-500"}`}
              >
                <Icon d={ICONS.check} /> {x.done ? t("Buka kembali") : t("Tandai selesai")}
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

export const CONFETTI = ["#F06D1D", "#FFD166", "#FF5E5B", "#FBB66B"];
