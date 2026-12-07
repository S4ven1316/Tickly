import type * as React from "react";
import { assessDay } from "../lib";
import type { PlanItem, Task } from "../lib";
import { FoxFace, Icon, ICONS } from "../ui";
import { useI18n } from "../i18n";
import { useEsc } from "../hooks/useEsc";

export function OverloadGuard({
  guard,
  capHours,
  fmtH,
  onKeep,
  onAccept,
}: {
  guard: {
    fresh: PlanItem[];
    moved: PlanItem[];
    a: ReturnType<typeof assessDay>;
    key: string;
  };
  capHours: number;
  fmtH: (m: number) => string;
  onKeep: () => void;
  onAccept: () => void;
}) {
  const { t } = useI18n();
  useEsc(onKeep);
  const names = guard.moved.map((i) => `"${i.sub ? i.sub.title : i.task.title}"`).join(", ");
  return (
    <div className="fixed inset-0 z-75 grid place-items-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" />
      <div
        role="alertdialog"
        aria-modal
        className="anim-pop relative w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-800"
      >
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-fox-espresso">
          <FoxFace mood="sleepy" className="h-8 w-8 text-orange-400" accent="#26130A" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold">{t("Beban hari ini kelewat padat")}</h2>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {guard.a.reasons.includes("cap") && (
            <li>
              {t("Rencana hari ini ±{h} jam, sementara batas harianmu {cap} jam.", {
                h: fmtH(guard.a.totalMin),
                cap: capHours,
              })}
            </li>
          )}
          {guard.a.reasons.includes("pileup") && (
            <li>
              {t("Ada {n} tugas urgent yang mepet sekaligus.", {
                n: guard.a.nearUrgent,
              })}
            </li>
          )}
          <li className="font-semibold text-slate-700 dark:text-slate-200">
            {guard.moved.length
              ? t("Saranku: geser {names} ke Besok di Rencana 7 Hari (deadline tidak berubah).", {
                  names,
                })
              : t("Satu task ini saja sudah besar. Coba pecah jadi sub-task supaya lebih ringan.")}
          </li>
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            onClick={onKeep}
            className="rounded-xl border border-stone-300 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-stone-100 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {t("Tetap Mau")}
          </button>
          <button
            onClick={onAccept}
            className="rounded-xl bg-orange-400 py-2.5 text-sm font-bold text-white transition hover:bg-orange-500"
          >
            {t("Oke")}
            {guard.moved.length > 0 && (
              <span className="block text-[10px] font-semibold opacity-80">
                {t("Geser {n} task", { n: guard.moved.length })}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CompleteWarning({
  task,
  onClose,
  onReview,
  onCompleteAll,
}: {
  task: Task;
  onClose: () => void;
  onReview: () => void;
  onCompleteAll: () => void;
}) {
  const { t } = useI18n();
  useEsc(onClose);
  const n = task.subtasks.filter((s) => !s.done).length;
  return (
    <div className="fixed inset-0 z-70 grid place-items-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" />
      <div
        role="alertdialog"
        aria-modal
        className="anim-pop relative w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-800"
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-300/15 dark:text-amber-200">
          <Icon d={ICONS.note} className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-lg font-extrabold">{t("Sub-task belum tuntas")}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {t(
            '"{title}" masih punya {n} sub-task yang belum dicentang. Mau dicek dulu, atau langsung tandai semuanya selesai?',
            { title: task.title, n },
          )}
        </p>
        <div className="mt-5 space-y-2">
          <button
            onClick={onReview}
            className="w-full rounded-xl bg-orange-400 py-2.5 text-sm font-bold text-white transition hover:bg-orange-500"
          >
            {t("Cek & Selesaikan Sub-task Dulu")}
          </button>
          <button
            onClick={onCompleteAll}
            className="w-full rounded-xl bg-fox-espresso py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-sky-400"
          >
            {t("Tandai Semua Selesai Sekaligus")}
          </button>
          <button
            onClick={onClose}
            className="w-full rounded-xl py-2 text-sm font-semibold text-slate-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-white/10"
          >
            {t("Batal")}
          </button>
        </div>
      </div>
    </div>
  );
}
