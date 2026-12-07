import type { ReactNode } from "react";
import { useI18n } from "../i18n";
import type { CatDef, Settings } from "../lib";
import { Icon, ICONS } from "../ui";
import type { AppCtl } from "./shared";

export function DashboardCatTab({
  settings,
  onChange,
  cats,
  ctl,
  categoryContent,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  cats: CatDef[];
  ctl: AppCtl;
  categoryContent: ReactNode;
}) {
  const { t } = useI18n();
  const metricLabel = (id: string) =>
    id === "active"
      ? t("Task Aktif")
      : id === "urgent"
        ? t("Tugas Urgent")
        : id === "mepet"
          ? t("Mepet")
          : id === "done"
            ? t("Selesai")
            : `#${t(id.slice(4))} (${t("jumlah task")})`;
  const allMetrics = [
    "active",
    "urgent",
    "mepet",
    "done",
    ...cats.map((category) => `cat:${category.name}`),
  ];
  const chosen = settings.metrics.filter((metric) =>
    allMetrics.includes(metric),
  );
  const unchosen = allMetrics.filter((metric) => !chosen.includes(metric));

  const moveMetric = (id: string, direction: -1 | 1) => {
    const metrics = [...chosen];
    const index = metrics.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= metrics.length) return;
    [metrics[index], metrics[target]] = [metrics[target], metrics[index]];
    onChange({ metrics });
  };

  return (
    <div className="w-full min-w-0 space-y-5 py-5">
      <section className="w-full min-w-0 rounded-2xl border border-stone-100 bg-stone-50/60 p-4 sm:p-5 dark:border-white/5 dark:bg-white/[0.03]">
        <p className="text-sm font-bold">{t("Kartu metrik")}</p>
        <p className="mt-0.5 text-xs text-slate-400">
          {t(
            "Pilih dan urutkan kartu di kolom kiri dashboard, termasuk jumlah task per kategori.",
          )}
        </p>
        <ul className="mt-4 w-full min-w-0 space-y-2">
          {chosen.map((id, index) => (
            <li
              key={id}
              className="flex w-full min-w-0 items-center gap-3 rounded-xl bg-white px-3.5 py-3 text-sm font-semibold dark:bg-white/5"
            >
              <span className="min-w-0 flex-1 truncate">{metricLabel(id)}</span>
              <button
                onClick={() => moveMetric(id, -1)}
                disabled={index === 0}
                aria-label={t("Naikkan")}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-stone-200 disabled:opacity-25 dark:hover:bg-white/10"
              >
                <Icon d={ICONS.chevron} className="h-3.5 w-3.5 rotate-180" />
              </button>
              <button
                onClick={() => moveMetric(id, 1)}
                disabled={index === chosen.length - 1}
                aria-label={t("Turunkan")}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-stone-200 disabled:opacity-25 dark:hover:bg-white/10"
              >
                <Icon d={ICONS.chevron} className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() =>
                  onChange({
                    metrics: chosen.filter((metric) => metric !== id),
                  })
                }
                aria-label={t("Sembunyikan")}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-stone-200 hover:text-rose-500 dark:hover:bg-white/10"
              >
                <Icon d={ICONS.x} className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
          {chosen.length === 0 && (
            <li className="rounded-xl border border-dashed border-stone-300 px-3 py-3 text-center text-xs text-slate-400 dark:border-white/15">
              {t("Tidak ada kartu metrik ditampilkan.")}
            </li>
          )}
        </ul>
        {unchosen.length > 0 && (
          <div className="mt-4 flex min-w-0 flex-wrap gap-2">
            {unchosen.map((id) => (
              <button
                key={id}
                onClick={() => onChange({ metrics: [...chosen, id] })}
                className="max-w-full rounded-full border border-dashed border-stone-300 px-3 py-1.5 text-left text-xs font-semibold text-slate-500 hover:border-orange-400 hover:text-orange-500 dark:border-white/20 dark:text-slate-300"
              >
                + {metricLabel(id)}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="w-full min-w-0 divide-y divide-stone-100 rounded-2xl border border-stone-100 bg-stone-50/60 px-4 sm:px-5 dark:divide-white/5 dark:border-white/5 dark:bg-white/[0.03]">
        <div className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm font-bold">{t("Tema")}</p>
          <div className="flex shrink-0 rounded-xl bg-stone-100 p-0.5 text-xs font-bold dark:bg-white/10">
            {(["light", "dark"] as const).map((theme) => (
              <button
                key={theme}
                onClick={() => ctl.setDark(theme === "dark")}
                aria-pressed={ctl.dark === (theme === "dark")}
                className={`rounded-[10px] px-3 py-1.5 transition ${ctl.dark === (theme === "dark") ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-300"}`}
              >
                {theme === "light" ? t("Terang") : t("Gelap")}
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm font-bold">{t("Bahasa")}</p>
          <div className="flex shrink-0 rounded-xl bg-stone-100 p-0.5 text-xs font-bold dark:bg-white/10">
            {(["id", "en"] as const).map((language) => (
              <button
                key={language}
                onClick={() => ctl.setLang(language)}
                aria-pressed={ctl.lang === language}
                className={`rounded-[10px] px-3 py-1.5 transition ${ctl.lang === language ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-300"}`}
              >
                {language.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="w-full min-w-0 rounded-2xl border border-stone-100 bg-stone-50/60 p-4 sm:p-5 dark:border-white/5 dark:bg-white/[0.03]">
        <p className="text-sm font-bold">{t("Kategori")}</p>
        <p className="mb-3 mt-0.5 text-xs text-slate-400">
          {t("Tambah kategori kustom atau hapus yang tidak dipakai.")}
        </p>
        {categoryContent}
      </section>
    </div>
  );
}
