import type * as React from "react";
import { effUrgency, fmtDate, subProgress, timeStatus } from "../lib";
import type { CatDef, Task } from "../lib";
import { catBadge, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";
import { useI18n } from "../i18n";
import type { Filter } from "./shared";

export function TaskRow({
  task,
  cats,
  now,
  i,
  pinned,
  canPin,
  onPin,
  onOpen,
  onToggle,
  onDelete,
}: {
  task: Task;
  cats: CatDef[];
  now: number;
  i: number;
  pinned: boolean;
  canPin: boolean;
  onPin: () => void;
  onOpen: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const { t, lang } = useI18n();
  const st = timeStatus(task.deadline, now, lang);
  const eu = effUrgency(task, now);
  const u = URGENCY[eu.level];
  const sp = subProgress(task);
  return (
    <article
      onClick={onOpen}
      className={`anim-pop group flex cursor-pointer gap-3 rounded-2xl border bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-800 ${task.done ? "border-stone-200/60 opacity-70 dark:border-white/5" : "border-stone-200 dark:border-white/10"}`}
      style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={task.done ? t("Batalkan selesai") : t("Tandai selesai")}
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition ${task.done ? "anim-check border-sky-400 bg-sky-400 text-white" : "border-stone-300 text-transparent hover:border-sky-400 hover:text-sky-400 dark:border-slate-500"}`}
      >
        <Icon d={ICONS.check} className="h-3.5 w-3.5" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <span
            className={`mt-2 h-2 w-2 shrink-0 rounded-full ${task.done ? "bg-slate-300 dark:bg-slate-600" : u.dot}`}
          />
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className={`text-left text-[15px] font-semibold leading-snug transition-colors ${task.done ? "text-slate-400 line-through decoration-sky-400 decoration-2 dark:text-slate-500" : ""}`}
          >
            {task.title}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-4">
          {!task.done && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[st.tone]}`}>
              {st.label}
            </span>
          )}
          {task.done && (
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
              {t("Selesai")}
            </span>
          )}
          <span
            title={
              eu.escalated
                ? t("Naik otomatis dari {level} karena deadline dekat.", {
                    level: t(URGENCY[task.urgency].label),
                  })
                : undefined
            }
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.badge}`}
          >
            {t(u.label)}
            {eu.escalated && " ↑"}
          </span>
          {task.category && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${catBadge(cats, task.category)}`}
            >
              {t(task.category)}
            </span>
          )}
          {task.deadline && (
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Icon d={ICONS.clock} className="h-3 w-3" /> {fmtDate(task.deadline, lang)}
            </span>
          )}
        </div>
        {sp.total > 0 && (
          <div className="mt-2.5 flex items-center gap-2 pl-4">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-100 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-500"
                style={{ width: `${(sp.done / sp.total) * 100}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {t("{done}/{total} sub-task", { done: sp.done, total: sp.total })}
            </span>
          </div>
        )}
      </div>
      {!task.done && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPin();
          }}
          disabled={!pinned && !canPin}
          aria-pressed={pinned}
          aria-label={
            pinned
              ? t("Geser ke Besok")
              : canPin
                ? t("Jadwalkan hari ini")
                : t("Fokus penuh (3 slot)")
          }
          title={
            pinned
              ? t("Geser ke Besok")
              : canPin
                ? t("Jadwalkan hari ini")
                : t("Fokus penuh (3 slot)")
          }
          className={`self-start rounded-lg p-1.5 transition disabled:opacity-30 ${pinned ? "text-orange-400" : "text-slate-300 hover:bg-orange-100 hover:text-orange-500 dark:hover:bg-orange-400/15 sm:opacity-0 sm:group-hover:opacity-100"}`}
        >
          <Icon d={ICONS.star} className={pinned ? "fill-current" : ""} />
        </button>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={t("Hapus")}
        className="self-start rounded-lg p-1.5 text-slate-300 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-400/15 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Icon d={ICONS.trash} />
      </button>
    </article>
  );
}

export function EmptyState({
  filter,
  searching,
  total,
}: {
  filter: Filter;
  searching: boolean;
  total: number;
}) {
  const { t } = useI18n();
  type Mood = "happy" | "cheer" | "sleepy";
  const msg: { m: Mood; t: string; s: string } = searching
    ? {
        m: "sleepy",
        t: "Tidak ketemu",
        s: "Coba kata kunci atau kategori lain.",
      }
    : filter === "selesai"
      ? {
          m: "happy",
          t: "Belum ada yang selesai",
          s: "Centang task pertamamu, rasanya enak kok.",
        }
      : filter === "urgent"
        ? {
            m: "cheer",
            t: "Tidak ada yang urgent",
            s: "Tarik napas dulu, kamu aman.",
          }
        : filter === "dekat"
          ? {
              m: "cheer",
              t: "Deadline masih longgar",
              s: "Tidak ada yang jatuh tempo dalam 2 hari.",
            }
          : total === 0
            ? {
                m: "happy",
                t: "Daftar masih kosong",
                s: "Tambah task pertamamu di atas, mulai dari yang kecil.",
              }
            : {
                m: "cheer",
                t: "Semua beres!",
                s: "Saatnya rehat, kamu sudah keren hari ini.",
              };
  return (
    <div className="anim-pop rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-white/15">
      <FoxFace
        mood={msg.m}
        className="anim-float mx-auto h-16 w-16 text-orange-400"
        accent="#26130A"
      />
      <p className="mt-3 font-bold">{t(msg.t)}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t(msg.s)}</p>
    </div>
  );
}
