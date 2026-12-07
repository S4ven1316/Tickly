import { useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import { askAssistant, assessDay, buildBackup, buildWeek, dateKey, dayLabel, effUrgency, estMin, fmtDate, getUsers, HOUR, horizonOf, inDays, isMepet, keyToDate, loadWorkspace, loginUser, normalizeSettings, parseBackup, planItemOf, prefs, priorityScore, registerUser, saveWorkspace, seed, subProgress, suggestFocus, suggestions, timeStatus, toLocalInput, trimDay, uid, WEIGHT } from "../lib";
import type { AssistantCtx, BackupData, CatDef, Category, ChatMsg, ColorKey, FocusState, Lang, PlanItem, Settings, SortKey, Subtask, Task, TaskDraft, Urgency, User, WeekDay } from "../lib";
import { catBadge, COLORS, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";
import { EN, I18nContext, LANG_KEY, useI18n } from "../i18n";
import { LABEL } from "./shared";
import { useEsc } from "../hooks/useEsc";
import { CatPicker, DeadlinePicker, UrgencyPicker } from "./TaskEditor";

export function DraftCard({
  draft,
  cats,
  onChange,
  onSave,
  onDismiss,
}: {
  draft: TaskDraft;
  cats: CatDef[];
  onChange: (fn: (d: TaskDraft) => TaskDraft) => void;
  onSave: () => void;
  onDismiss: () => void;
}) {
  const { t, lang } = useI18n();
  const st = timeStatus(draft.deadline, Date.now(), lang);
  const chosen = draft.subtasks.filter((s) => s.checked).length;
  const tag = (
    <span className="ml-1.5 rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold normal-case tracking-normal text-orange-700 dark:bg-orange-400/20 dark:text-orange-300">
      {t("disarankan")}
    </span>
  );
  const setSub = (id: string, p: Partial<TaskDraft["subtasks"][number]>) =>
    onChange((d) => ({
      ...d,
      subtasks: d.subtasks.map((s) => (s.id === id ? { ...s, ...p } : s)),
    }));
  return (
    <div className="mt-3 space-y-3.5 rounded-2xl border border-orange-200 bg-orange-50/60 p-3.5 text-slate-800 dark:border-orange-400/25 dark:bg-white/5 dark:text-slate-100">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-300">
        <FoxFace className="h-5 w-5 text-orange-400" accent="#26130A" />{" "}
        {t("Pratinjau task")}
      </div>
      <input
        value={draft.title}
        onChange={(e) => onChange((d) => ({ ...d, title: e.target.value }))}
        aria-label={t("Nama task")}
        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-orange-300 dark:border-white/10 dark:bg-slate-900"
      />
      <div>
        <p className={`${LABEL} mb-1.5 flex items-center`}>
          {t("Deadline")}
          <span
            className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal ${TONE[st.tone]}`}
          >
            {st.label}
          </span>
        </p>
        <DeadlinePicker
          value={draft.deadline ? toLocalInput(new Date(draft.deadline)) : ""}
          onChange={(v) =>
            onChange((d) => ({
              ...d,
              deadline: v ? new Date(v).toISOString() : null,
            }))
          }
        />
      </div>
      <div>
        <p className={`${LABEL} mb-1.5 flex items-center`}>
          {t("Urgensi")}
          {draft.guessed.urgency && tag}
        </p>
        <UrgencyPicker
          value={draft.urgency}
          onChange={(u) =>
            onChange((d) => ({
              ...d,
              urgency: u,
              guessed: { ...d.guessed, urgency: false },
            }))
          }
        />
      </div>
      <div>
        <p className={`${LABEL} mb-1.5 flex items-center`}>
          {t("Kategori")}
          {draft.guessed.category && tag}
        </p>
        <CatPicker
          cats={cats}
          value={draft.category}
          onChange={(c) =>
            onChange((d) => ({
              ...d,
              category: c,
              guessed: { ...d.guessed, category: false },
            }))
          }
        />
      </div>
      <div>
        <p className={`${LABEL} mb-1.5`}>{t("Sub-task disarankan")}</p>
        <ul className="space-y-1">
          {draft.subtasks.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 dark:bg-slate-900/60"
            >
              <button
                type="button"
                onClick={() => setSub(s.id, { checked: !s.checked })}
                aria-pressed={s.checked}
                aria-label={s.title}
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition ${s.checked ? "border-orange-400 bg-orange-400 text-white" : "border-stone-300 text-transparent dark:border-slate-500"}`}
              >
                <Icon d={ICONS.check} className="h-3 w-3" />
              </button>
              <input
                value={s.title}
                onChange={(e) => setSub(s.id, { title: e.target.value })}
                aria-label={t("Judul sub-task")}
                className={`min-w-0 flex-1 bg-transparent text-xs outline-none ${s.checked ? "" : "text-slate-400 line-through"}`}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-2">
        <button
          onClick={onSave}
          disabled={!draft.title.trim()}
          className="flex-1 rounded-xl bg-orange-400 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-orange-500 disabled:opacity-50"
        >
          {t("Simpan ke Daftar Task")}
          <span className="block text-[10px] font-semibold opacity-80">
            {t("{n} sub-task dipilih", { n: chosen })}
          </span>
        </button>
        <button
          onClick={onDismiss}
          className="rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-white/10"
        >
          {t("Batal")}
        </button>
      </div>
    </div>
  );
}

export function AssistantDrawer({
  open,
  onClose,
  tasks,
  chat,
  setChat,
  onApply,
  focusCtx,
  autoPrompt,
  onPromptDone,
  taskTitle,
  cats,
  onDraftChange,
  onDraftSave,
  onDraftDismiss,
  onOpenTask,
}: {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  chat: ChatMsg[];
  setChat: React.Dispatch<React.SetStateAction<ChatMsg[]>>;
  onApply: (id: string) => void;
  focusCtx: AssistantCtx;
  autoPrompt: string | null;
  onPromptDone: () => void;
  taskTitle: (id: string) => string;
  cats: CatDef[];
  onDraftChange: (msgId: string, fn: (d: TaskDraft) => TaskDraft) => void;
  onDraftSave: (msgId: string) => void;
  onDraftDismiss: (msgId: string) => void;
  onOpenTask: (taskId: string) => void;
}) {
  const { t, lang } = useI18n();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, busy, open]);
  useEsc(onClose, open);

  // Prompt otomatis dari tombol di luar drawer (mis. "Minta AI sebarkan jadwal" di tab 7 hari).
  useEffect(() => {
    if (open && autoPrompt && !busy) {
      onPromptDone();
      send(autoPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoPrompt]);

  const send = async (text: string) => {
    const v = text.trim();
    if (!v || busy) return;
    setChat((c) => [...c, { id: uid(), role: "user", text: v }]);
    setInput("");
    setBusy(true);
    const r = await askAssistant(v, tasks, chat, lang, cats, focusCtx);
    setChat((c) => [
      ...c,
      { id: uid(), role: "ai", text: r.text, action: r.action, draft: r.draft },
    ]);
    setBusy(false);
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-stone-200 bg-canvas shadow-2xl transition-transform duration-300 ease-out dark:border-white/10 dark:bg-slate-900 ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-fox-espresso">
              <FoxFace className="h-6 w-6 text-orange-400" accent="#26130A" />
            </span>
            <div>
              <p className="font-bold leading-tight">{t("AI Assistant")}</p>
              <p className="text-xs text-slate-400">
                {t("Membaca {n} task aktifmu", {
                  n: tasks.filter((x) => !x.done).length,
                })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {chat.length > 0 && (
              <button
                onClick={() => setChat([])}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:bg-white/60 dark:hover:bg-white/10"
              >
                {t("Hapus chat")}
              </button>
            )}
            <button
              onClick={onClose}
              aria-label={t("Tutup")}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/60 dark:hover:bg-white/10"
            >
              <Icon d={ICONS.x} className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
          {chat.length === 0 && (
            <div className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">
              {t(
                'Hai! Ketik task barumu dengan bahasa biasa (mis. "laporan CB deadline besok jam 8 malam, urgent") dan aku buatkan drafnya. Aku juga bisa cek kepadatan jadwal, menentukan mulai dari mana, dan memecah task jadi sub-task.',
              )}
            </div>
          )}
          {chat.map((m) => (
            <div
              key={m.id}
              className={`anim-pop flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`${m.draft ? "w-full" : "max-w-[88%]"} rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-orange-400 text-white" : "rounded-bl-md bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"}`}
              >
                <span className="whitespace-pre-line">{m.text}</span>
                {m.draft && !m.draftState && (
                  <DraftCard
                    draft={m.draft}
                    cats={cats}
                    onChange={(fn) => onDraftChange(m.id, fn)}
                    onSave={() => onDraftSave(m.id)}
                    onDismiss={() => onDraftDismiss(m.id)}
                  />
                )}
                {m.draft && m.draftState === "saved" && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-sky-100 px-3 py-2 text-xs font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                    <span className="flex items-center gap-1.5">
                      <Icon d={ICONS.check} className="h-3.5 w-3.5" />{" "}
                      {t("Tersimpan ke daftar task")}
                    </span>
                    {m.savedId && (
                      <button
                        onClick={() => onOpenTask(m.savedId!)}
                        className="rounded-lg bg-white/70 px-2.5 py-1 hover:bg-white dark:bg-white/10"
                      >
                        {t("Lihat task")}
                      </button>
                    )}
                  </div>
                )}
                {m.draft && m.draftState === "dismissed" && (
                  <p className="mt-2 text-xs font-semibold text-slate-400">
                    {t("Dibatalkan")}
                  </p>
                )}
                {m.action && (
                  <button
                    onClick={() => onApply(m.id)}
                    disabled={m.applied}
                    className={`mt-3 block w-full rounded-xl px-3 py-2 text-xs font-bold transition ${m.applied ? "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300" : "bg-orange-400 text-white hover:bg-orange-500"}`}
                  >
                    {m.applied
                      ? t("Sudah ditambahkan")
                      : m.action.type === "focus"
                        ? t("Jadikan Fokus Utama")
                        : m.action.type === "reschedule"
                          ? t("Terapkan penyebaran jadwal")
                          : t('Terapkan ke "{title}"', {
                              title: taskTitle(m.action.taskId),
                            })}
                  </button>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex">
              <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm dark:bg-slate-800">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
                    style={{ animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-stone-200 p-4 dark:border-white/10">
          <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {suggestions(lang, tasks).map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={busy}
                className="shrink-0 rounded-full bg-orange-100 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-200 disabled:opacity-50 dark:bg-orange-400/15 dark:text-orange-200 dark:hover:bg-orange-400/25"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("Ketik task baru atau tanya soal jadwal…")}
              className="flex-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-200/50 dark:border-white/10 dark:bg-slate-800 dark:focus:ring-orange-400/20"
            />
            <button
              disabled={busy || !input.trim()}
              aria-label={t("Kirim")}
              className="grid h-11 w-11 place-items-center rounded-xl bg-orange-400 text-white transition hover:bg-orange-500 disabled:opacity-40"
            >
              <Icon d={ICONS.send} className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
