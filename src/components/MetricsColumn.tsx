import { useI18n } from "../i18n";

type Metric = {
  label: string;
  value: string | number;
  hint: string;
  tint: string;
};

export function MetricsColumn({
  stats,
  progress,
  doneCount,
  total,
}: {
  stats: Metric[];
  progress: number;
  doneCount: number;
  total: number;
}) {
  const { t } = useI18n();

  return (
    <div className="min-w-0 space-y-3 lg:col-span-3">
      <div className="grid min-w-0 grid-cols-2 gap-3">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="anim-pop min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-800"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <span
              className={`inline-block max-w-full truncate rounded-full px-2.5 py-0.5 text-[11px] font-bold ${stat.tint}`}
            >
              {stat.label}
            </span>
            <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none">{stat.value}</p>
            <p className="mt-1.5 text-xs text-slate-400">{stat.hint}</p>
          </div>
        ))}
      </div>
      <div className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 font-semibold">
            {total === 0
              ? t("Belum ada task")
              : progress === 100
                ? t("Semua beres! 🎉")
                : t("Progress penyelesaian")}
          </span>
          <span className="shrink-0 font-bold tabular-nums text-slate-500 dark:text-slate-400">
            {progress}% · {doneCount}/{total}
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-100 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-orange-400 transition-all duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
