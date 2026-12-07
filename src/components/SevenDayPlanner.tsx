import { useEffect, useMemo, useRef, useState } from "react";
import type * as React from "react";
import { askAssistant, assessDay, buildBackup, buildWeek, dateKey, dayLabel, effUrgency, estMin, fmtDate, getUsers, HOUR, horizonOf, inDays, isMepet, keyToDate, loadWorkspace, loginUser, normalizeSettings, parseBackup, planItemOf, prefs, priorityScore, registerUser, saveWorkspace, seed, subProgress, suggestFocus, suggestions, timeStatus, toLocalInput, trimDay, uid, WEIGHT } from "../lib";
import type { AssistantCtx, BackupData, CatDef, Category, ChatMsg, ColorKey, FocusState, Lang, PlanItem, Settings, SortKey, Subtask, Task, TaskDraft, Urgency, User, WeekDay } from "../lib";
import { catBadge, COLORS, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";
import { EN, I18nContext, LANG_KEY, useI18n } from "../i18n";
import { PlanTarget } from "./shared";

export function PlanCard({
  item,
  days,
  cats,
  now,
  compact,
  scheduled,
  onOpen,
  onPlan,
  onPlanSub,
}: {
  item: PlanItem;
  days: WeekDay[];
  cats: CatDef[];
  now: number;
  compact?: boolean;
  scheduled: boolean;
  onOpen: () => void;
  onPlan: (date: string | null) => void;
  onPlanSub: (subId: string, date: string | null) => void;
}) {
  const { t, lang } = useI18n();
  const loc = lang === "en" ? "en-US" : "id-ID";
  const [menu, setMenu] = useState(false);
  const [subs, setSubs] = useState(false);
  const x = item.task;
  const u = URGENCY[effUrgency(x, now).level];
  const sp = subProgress(x);
  const st = timeStatus(x.deadline, now, lang);
  const dkey = x.deadline ? dateKey(new Date(x.deadline)) : null;
  const conflict = !!dkey && item.date !== "" && item.date > dkey; // rencana jatuh setelah deadline
  const laterKey = dateKey(
    new Date(keyToDate(days[6].key).getTime() + 86400000 * 1.5),
  );
  const short = (d: WeekDay) =>
    d.i === 0
      ? t("Hari Ini")
      : d.i === 1
        ? t("Besok")
        : `${d.start.toLocaleDateString(loc, { weekday: "short" })} ${d.start.getDate()}`;
  const undone = x.subtasks.filter((s) => !s.done);
  const chips = (
    <div
      className="anim-pop mt-1.5 flex flex-wrap gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      {days.map((d) => (
        <button
          key={d.i}
          onClick={() => {
            onPlan(d.key);
            setMenu(false);
          }}
          disabled={d.key === item.date}
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold disabled:opacity-40 ${d.over ? "bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-400/15 dark:text-rose-300" : "bg-stone-100 text-slate-600 hover:bg-orange-100 hover:text-orange-700 dark:bg-white/10 dark:text-slate-300"}`}
        >
          {short(d)}
        </button>
      ))}
      <button
        onClick={() => {
          onPlan(laterKey);
          setMenu(false);
        }}
        className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-orange-100 dark:bg-white/10 dark:text-slate-300"
      >
        {t("Nanti")}
      </button>
      {scheduled && (
        <button
          onClick={() => {
            onPlan(null);
            setMenu(false);
          }}
          className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:text-rose-500"
        >
          {t("Batal jadwal")}
        </button>
      )}
    </div>
  );
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(
          "text/plain",
          JSON.stringify({ taskId: x.id, subId: item.sub?.id }),
        );
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onOpen}
      className="cursor-pointer rounded-xl border border-stone-200 bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-800"
    >
      <div className="flex items-start gap-1.5">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${u.dot}`} />
        <div className="min-w-0">
          <p className="text-xs font-semibold leading-snug">
            {item.sub ? item.sub.title : x.title}
          </p>
          {item.sub && (
            <p className="text-[10px] text-slate-400">↳ {x.title}</p>
          )}
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${u.badge}`}
        >
          {t(u.label)}
        </span>
        {x.category && !compact && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${catBadge(cats, x.category)}`}
          >
            {t(x.category)}
          </span>
        )}
        {item.carried && (
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-300/15 dark:text-amber-200">
            {t("Tertinggal")}
          </span>
        )}
      </div>
      {/* Deadline asli selalu terlihat agar tetap sadar tenggat */}
      <p
        className={`mt-1.5 flex items-center gap-1 text-[10px] font-semibold ${st.tone === "late" ? "text-rose-600 dark:text-rose-300" : st.tone === "soon" ? "text-amber-700 dark:text-amber-200" : "text-slate-400"}`}
      >
        <Icon d={ICONS.clock} className="h-3 w-3" /> {t("Deadline")}:{" "}
        {x.deadline
          ? `${st.label}${compact ? "" : ` · ${fmtDate(x.deadline, lang)}`}`
          : st.label}
      </p>
      {conflict && (
        <p className="mt-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-400/20 dark:text-rose-300">
          {t("Rencana setelah deadline")}
        </p>
      )}
      {!item.sub && sp.total > 0 && (
        <div className="mt-1.5 flex items-center gap-1.5">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-sky-400"
              style={{ width: `${(sp.done / sp.total) * 100}%` }}
            />
          </div>
          <span className="text-[10px] font-semibold text-slate-400">
            {sp.done}/{sp.total}
          </span>
        </div>
      )}
      <div
        className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          className="text-[10px] font-bold text-slate-400 hover:text-orange-500"
        >
          ⇄ {scheduled ? t("Pindah") : t("Jadwalkan")}
        </button>
        {!item.sub && undone.length > 0 && (
          <button
            onClick={() => setSubs((v) => !v)}
            aria-expanded={subs}
            className="text-[10px] font-bold text-slate-400 hover:text-orange-500"
          >
            {t("Per sub-task")} ({undone.length})
          </button>
        )}
      </div>
      {(menu || !scheduled) && chips}
      {subs && (
        <ul
          className="anim-pop mt-1.5 space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          {undone.map((sb) => (
            <li key={sb.id} className="flex items-center gap-1.5">
              <span className="min-w-0 flex-1 truncate text-[10px] text-slate-500 dark:text-slate-300">
                {sb.title}
              </span>
              <select
                value={
                  sb.plannedDate && days.some((d) => d.key === sb.plannedDate)
                    ? sb.plannedDate
                    : sb.plannedDate
                      ? "later"
                      : ""
                }
                onChange={(e) =>
                  onPlanSub(
                    sb.id,
                    e.target.value === ""
                      ? null
                      : e.target.value === "later"
                        ? laterKey
                        : e.target.value,
                  )
                }
                aria-label={sb.title}
                className="max-w-26 rounded-md border border-stone-200 bg-transparent px-1 py-0.5 text-[10px] dark:border-white/10 dark:bg-slate-800"
              >
                <option value="">{t("Ikut task")}</option>
                {days.map((d) => (
                  <option key={d.key} value={d.key}>
                    {short(d)}
                  </option>
                ))}
                <option value="later">{t("Nanti")}</option>
              </select>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WeekView({
  week,
  capHours,
  now,
  cats,
  fmtH,
  onOpen,
  onPlan,
  onAskAi,
}: {
  week: { days: WeekDay[]; unscheduled: Task[]; later: PlanItem[] };
  capHours: number;
  now: number;
  cats: CatDef[];
  fmtH: (m: number) => string;
  onOpen: (id: string) => void;
  onPlan: (target: PlanTarget, date: string | null) => void;
  onAskAi: (kind: "spread" | "auto") => void;
}) {
  const { t, lang } = useI18n();
  const { days, unscheduled, later } = week;
  const [hover, setHover] = useState<string | null>(null);
  const loc = lang === "en" ? "en-US" : "id-ID";
  const overCount = days.filter((d) => d.over).length;
  const planned = days.reduce((a, d) => a + d.items.length, 0);
  const laterKey = dateKey(
    new Date(keyToDate(days[6].key).getTime() + 86400000 * 1.5),
  );

  // Drop: date string = jadwalkan ke tanggal itu, "none" = belum dijadwalkan, "later" = Nanti.
  const dropOn = (e: React.DragEvent, slot: string) => {
    e.preventDefault();
    setHover(null);
    try {
      const target = JSON.parse(
        e.dataTransfer.getData("text/plain"),
      ) as PlanTarget;
      onPlan(
        target,
        slot === "none" ? null : slot === "later" ? laterKey : slot,
      );
    } catch {
      /* bukan payload kartu */
    }
  };
  const dz = (slot: string) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setHover(slot);
    },
    onDragLeave: () => setHover((h) => (h === slot ? null : h)),
    onDrop: (e: React.DragEvent) => dropOn(e, slot),
  });
  const card = (it: PlanItem, scheduled: boolean, compact: boolean) => (
    <PlanCard
      key={it.key}
      item={it}
      days={days}
      cats={cats}
      now={now}
      compact={compact}
      scheduled={scheduled}
      onOpen={() => onOpen(it.task.id)}
      onPlan={(d) => onPlan({ taskId: it.task.id, subId: it.sub?.id }, d)}
      onPlanSub={(sid, d) => onPlan({ taskId: it.task.id, subId: sid }, d)}
    />
  );

  return (
    <section className="mt-5" aria-label={t("Rencana 7 Hari")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {overCount > 0
            ? t("{n} hari terlalu padat", { n: overCount })
            : t("Beban 7 hari sudah cukup merata")}{" "}
          · {t("{n} item direncanakan", { n: planned })}
        </p>
        <button
          onClick={() => onAskAi("spread")}
          disabled={overCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-400 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-orange-500 disabled:bg-white disabled:text-slate-400 disabled:shadow-sm dark:disabled:bg-white/10"
        >
          <FoxFace className="h-4 w-4 text-white" accent="#F06D1D" />{" "}
          {t("Minta AI sebarkan jadwal")}
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-400">
        {t(
          "Memindahkan rencana tidak mengubah deadline asli. Seret kartu ke hari lain atau pakai tombol Pindah.",
        )}
      </p>

      <div className="mt-3 space-y-3 lg:grid lg:grid-cols-7 lg:gap-2 lg:space-y-0">
        {days.map((d) => (
          <div
            key={d.i}
            {...dz(d.key)}
            className={`rounded-2xl border p-2.5 transition ${hover === d.key ? "border-orange-400 bg-orange-50 dark:bg-orange-400/10" : d.over ? "border-rose-300 bg-rose-50/60 dark:border-rose-400/40 dark:bg-rose-400/5" : "border-stone-200 bg-white/60 dark:border-white/10 dark:bg-white/5"} ${d.i === 0 ? "ring-2 ring-orange-300/60" : ""}`}
          >
            <div className="flex items-baseline justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wide">
                {d.i < 2
                  ? dayLabel(d.start, d.i, lang)
                  : d.start.toLocaleDateString(loc, { weekday: "short" })}
              </p>
              <p className="text-[11px] font-semibold text-slate-400">
                {d.start.toLocaleDateString(loc, {
                  day: "numeric",
                  month: "short",
                })}
              </p>
            </div>
            <div className="mt-2">
              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                <span>
                  {t("{n} jam", { n: fmtH(d.mins) })} / {capHours}
                </span>
                {d.over && (
                  <span className="rounded-full bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700 dark:bg-rose-400/20 dark:text-rose-300">
                    {t("Padat")}
                  </span>
                )}
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${d.over ? "bg-rose-400" : "bg-orange-400"}`}
                  style={{
                    width: `${Math.min(100, (d.mins / (capHours * 60)) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className="mt-2.5 space-y-2">
              {d.items.length === 0 && (
                <p className="rounded-xl border border-dashed border-stone-300 px-2 py-3 text-center text-[11px] text-slate-400 dark:border-white/15">
                  {t("Kosong")}
                </p>
              )}
              {d.items.map((it) => card(it, true, true))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div
          {...dz("none")}
          className={`rounded-2xl border p-3 transition ${hover === "none" ? "border-orange-400 bg-orange-50 dark:bg-orange-400/10" : "border-stone-200 bg-white/60 dark:border-white/10 dark:bg-white/5"}`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide">
              {t("Belum Dijadwalkan")}{" "}
              <span className="ml-1 text-slate-400">{unscheduled.length}</span>
            </h3>
            {unscheduled.length > 0 && (
              <button
                onClick={() => onAskAi("auto")}
                className="rounded-lg bg-orange-100 px-2 py-1 text-[10px] font-bold text-orange-700 hover:bg-orange-200 dark:bg-orange-400/15 dark:text-orange-300"
              >
                {t("Minta AI jadwalkan")}
              </button>
            )}
          </div>
          <div className="mt-2.5 space-y-2">
            {unscheduled.length === 0 && (
              <p className="rounded-xl border border-dashed border-stone-300 px-2 py-3 text-center text-[11px] text-slate-400 dark:border-white/15">
                {t("Semua task sudah punya hari pengerjaan.")}
              </p>
            )}
            {unscheduled.map((x) =>
              card(
                { key: x.id, task: x, mins: 0, date: "", carried: false },
                false,
                false,
              ),
            )}
          </div>
        </div>
        <div
          {...dz("later")}
          className={`rounded-2xl border p-3 transition ${hover === "later" ? "border-orange-400 bg-orange-50 dark:bg-orange-400/10" : "border-stone-200 bg-white/60 dark:border-white/10 dark:bg-white/5"}`}
        >
          <h3 className="text-xs font-extrabold uppercase tracking-wide">
            {t("> 7 Hari Lagi")}{" "}
            <span className="ml-1 text-slate-400">{later.length}</span>
          </h3>
          <div className="mt-2.5 space-y-2">
            {later.length === 0 && (
              <p className="rounded-xl border border-dashed border-stone-300 px-2 py-3 text-center text-[11px] text-slate-400 dark:border-white/15">
                {t("Belum ada rencana lebih dari seminggu.")}
              </p>
            )}
            {later.map((it) => (
              <div key={it.key}>
                <p className="mb-1 text-[10px] font-bold text-slate-400">
                  {t("Rencana")}:{" "}
                  {keyToDate(it.date).toLocaleDateString(loc, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </p>
                {card(it, true, false)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
