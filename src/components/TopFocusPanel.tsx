import type { Dispatch, SetStateAction } from "react";
import { useI18n } from "../i18n";
import { effUrgency, planItemOf, subProgress, timeStatus } from "../lib";
import type { CatDef, FocusState, Lang, PlanItem, Task, WeekDay } from "../lib";
import { catBadge, FoxFace, Icon, ICONS, TONE, URGENCY } from "../ui";

type Props = {
  slots: number;
  planned: PlanItem[];
  todayLoad: WeekDay;
  capHours: number;
  setCapHours: (update: (hours: number) => number) => void;
  active: Task[];
  tasks: Task[];
  openDetail: (id: string) => void;
  moveFocus: (key: string, direction: -1 | 1) => void;
  ordered: PlanItem[];
  pushTomorrow: (item: PlanItem) => void;
  finishItem: (item: PlanItem) => void;
  aiSuggest: Task[];
  setDismissed: Dispatch<SetStateAction<string[]>>;
  plannedExtra: number;
  setTab: (tab: "list" | "week") => void;
  focusState: FocusState;
  setFocusState: Dispatch<SetStateAction<FocusState>>;
  pickerList: Task[];
  pickerOpen: boolean;
  setPickerOpen: Dispatch<SetStateAction<boolean>>;
  addTaskToday: (id: string) => void;
  scheduleToday: (items: PlanItem[]) => void;
  todayKey: string;
  now: number;
  lang: Lang;
  cats: CatDef[];
  fmtH: (minutes: number) => string;
};

export function TopFocusPanel({
  slots,
  planned,
  todayLoad,
  capHours,
  setCapHours,
  active,
  tasks,
  openDetail,
  moveFocus,
  ordered,
  pushTomorrow,
  finishItem,
  aiSuggest,
  setDismissed,
  plannedExtra,
  setTab,
  focusState,
  setFocusState,
  pickerList,
  pickerOpen,
  setPickerOpen,
  addTaskToday,
  scheduleToday,
  todayKey,
  now,
  lang,
  cats,
  fmtH,
}: Props) {
  const { t } = useI18n();
  return (
    <aside className="min-w-0 rounded-2xl border border-fox-espresso bg-fox-espresso p-4 text-white shadow-sm dark:border-white/10 lg:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-fox-honey">
          <Icon d={ICONS.flame} className="h-4 w-4 text-orange-400" />{" "}
          {t("Fokus Utama · Top {n}", { n: slots })}
        </h2>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${planned.length ? "bg-white/15 text-white" : "bg-fox-honey/20 text-fox-honey"}`}
        >
          {planned.length ? t("Rencana Hari Ini") : t("Saran AI")}
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-white/10 p-2.5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white/80">
          <span>
            {t("Beban fokus")}: {t("{n} jam", { n: fmtH(todayLoad.mins) })} / {capHours}
          </span>
          <span className="flex items-center gap-1">
            {t("Batas harian")}
            <button
              onClick={() => setCapHours((h) => Math.max(2, h - 1))}
              aria-label={t("Kurangi batas")}
              className="grid h-5 w-5 place-items-center rounded-md bg-white/15 hover:bg-white/25"
            >
              −
            </button>
            <button
              onClick={() => setCapHours((h) => Math.min(12, h + 1))}
              aria-label={t("Tambah batas")}
              className="grid h-5 w-5 place-items-center rounded-md bg-white/15 hover:bg-white/25"
            >
              +
            </button>
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
          <div
            className={`h-full rounded-full transition-all duration-500 ${todayLoad.over ? "bg-rose-400" : "bg-fox-honey"}`}
            style={{
              width: `${Math.min(100, (todayLoad.mins / (capHours * 60)) * 100)}%`,
            }}
          />
        </div>
        {todayLoad.over && (
          <p className="mt-1.5 text-[11px] font-semibold text-rose-300">
            {t("Melebihi batas harian")}
          </p>
        )}
      </div>

      {active.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-white/20 px-4 py-8 text-center text-sm text-white/70">
          <FoxFace
            mood={tasks.length ? "cheer" : "happy"}
            className="anim-float mx-auto mb-2 h-14 w-14 text-orange-400"
            accent="#26130A"
          />
          <p>
            {tasks.length
              ? t("Tidak ada task aktif. Waktunya rehat!")
              : t("Tambah task pertamamu, nanti prioritasnya muncul di sini.")}
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {planned.map((it, i) => {
            const x = it.task;
            const st = timeStatus(x.deadline, now, lang);
            const sp = subProgress(x);
            return (
              <div
                key={it.key}
                onClick={() => openDetail(x.id)}
                className="anim-pop cursor-pointer rounded-xl bg-white/10 p-3.5 transition hover:-translate-y-0.5 hover:bg-white/15"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-fox-honey">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-orange-400 text-white">
                      {i + 1}
                    </span>
                    {t(i === 0 ? "Mulai dari sini" : i === 1 ? "Berikutnya" : "Setelah itu")}
                  </div>
                  <div
                    className="flex items-center gap-0.5 text-white/60"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => moveFocus(it.key, -1)}
                      disabled={i === 0}
                      aria-label={t("Naikkan")}
                      className="rounded-md p-1 hover:bg-white/15 hover:text-white disabled:opacity-25"
                    >
                      <Icon d={ICONS.chevron} className="h-3.5 w-3.5 rotate-180" />
                    </button>
                    <button
                      onClick={() => moveFocus(it.key, 1)}
                      disabled={i === ordered.length - 1}
                      aria-label={t("Turunkan")}
                      className="rounded-md p-1 hover:bg-white/15 hover:text-white disabled:opacity-25"
                    >
                      <Icon d={ICONS.chevron} className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => pushTomorrow(it)}
                      aria-label={t("Geser ke Besok")}
                      title={t("Geser ke Besok")}
                      className="rounded-md p-1 hover:bg-white/15 hover:text-white"
                    >
                      <Icon d={ICONS.x} className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 font-bold leading-snug">{it.sub ? it.sub.title : x.title}</p>
                {it.sub && <p className="text-[11px] text-white/60">↳ {x.title}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[st.tone]}`}
                  >
                    {st.label}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${URGENCY[effUrgency(x, now).level].badge}`}
                  >
                    {t(URGENCY[effUrgency(x, now).level].label)}
                  </span>
                  {x.category && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${catBadge(cats, x.category)}`}
                    >
                      {t(x.category)}
                    </span>
                  )}
                  {it.carried && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      {t("Tertinggal")}
                    </span>
                  )}
                </div>
                {!it.sub && sp.total > 0 && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full bg-orange-400 transition-all duration-500"
                        style={{ width: `${(sp.done / sp.total) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-white/60">
                      {sp.done}/{sp.total}
                    </span>
                  </div>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    finishItem(it);
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-orange-400 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-500"
                >
                  <Icon d={ICONS.check} className="h-3.5 w-3.5" /> {t("Tandai selesai")}
                </button>
              </div>
            );
          })}

          {/* Slot kosong diisi saran AI (belum masuk rencana sampai disetujui) */}
          {aiSuggest.map((x, i) => {
            const st = timeStatus(x.deadline, now, lang);
            return (
              <div
                key={x.id}
                onClick={() => openDetail(x.id)}
                className="anim-pop cursor-pointer rounded-xl border border-dashed border-fox-honey/50 bg-fox-honey/5 p-3.5 transition hover:bg-fox-honey/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-fox-honey">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-fox-honey/25 text-fox-honey">
                      {planned.length + i + 1}
                    </span>
                    <span className="rounded-full bg-fox-honey px-2 py-0.5 text-[10px] font-extrabold text-fox-espresso">
                      {t("Disarankan AI")}
                    </span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDismissed((d) => [...d, x.id]);
                    }}
                    aria-label={t("Abaikan saran")}
                    title={t("Abaikan saran")}
                    className="rounded-md p-1 text-white/60 hover:bg-white/15 hover:text-white"
                  >
                    <Icon d={ICONS.x} className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 font-bold leading-snug">{x.title}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[st.tone]}`}
                  >
                    {st.label}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${URGENCY[effUrgency(x, now).level].badge}`}
                  >
                    {t(URGENCY[effUrgency(x, now).level].label)}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    scheduleToday([planItemOf(x, undefined, todayKey)]);
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-fox-honey px-3 py-1.5 text-xs font-bold text-fox-espresso transition hover:brightness-95"
                >
                  + {t("Jadwalkan hari ini")}
                </button>
              </div>
            );
          })}

          {plannedExtra > 0 && (
            <button
              onClick={() => setTab("week")}
              className="w-full rounded-lg py-1.5 text-xs font-semibold text-white/70 hover:bg-white/10 hover:text-white"
            >
              {t("+{n} lainnya hari ini", { n: plannedExtra })} · {t("Lihat Rencana 7 Hari")}
            </button>
          )}

          {planned.length < slots && (
            <div className="rounded-xl border border-dashed border-white/25 p-3">
              <button
                onClick={() => setPickerOpen((o) => !o)}
                aria-expanded={pickerOpen}
                className="flex w-full items-center justify-between text-xs font-bold text-white/80 hover:text-white"
              >
                <span>+ {t("Tambah ke Fokus")}</span>
                <span className="font-medium text-white/50">
                  {planned.length === 0 && aiSuggest.length === 0
                    ? t("Slot kosong, ruang untuk bernapas.")
                    : ""}
                </span>
              </button>
              {pickerOpen && (
                <ul className="anim-pop mt-2 space-y-1">
                  {pickerList.length === 0 && (
                    <li className="px-2 py-1.5 text-xs text-white/50">
                      {t("Tidak ada task lain")}
                    </li>
                  )}
                  {pickerList.map((x) => (
                    <li key={x.id}>
                      <button
                        onClick={() => addTaskToday(x.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-left text-xs hover:bg-white/20"
                      >
                        <span className="truncate font-semibold">{x.title}</span>
                        <span className="shrink-0 text-white/60">
                          {timeStatus(x.deadline, now, lang).label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {focusState.ids.length > 0 && (
            <button
              onClick={() => setFocusState({ mode: "ai", ids: [] })}
              className="w-full rounded-lg py-1.5 text-xs font-bold text-fox-honey hover:bg-white/10"
            >
              {t("Urutkan ulang sesuai AI")}
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
