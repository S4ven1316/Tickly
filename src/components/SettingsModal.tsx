import { useRef, useState } from "react";
import type * as React from "react";
import { parseBackup } from "../lib";
import type { BackupData, CatDef, ColorKey, Settings, SortKey, Task } from "../lib";
import { COLORS, Icon, ICONS } from "../ui";
import { useI18n } from "../i18n";
import { COLOR_KEYS, type AppCtl } from "./shared";
import { useEsc } from "../hooks/useEsc";
import { DashboardCatTab } from "./DashboardCatTab";

type SettingsTab = "priority" | "workflow" | "dashboard" | "data";

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-orange-400" : "bg-stone-300 dark:bg-white/20"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-5.5" : "left-0.5"}`}
      />
    </button>
  );
}

export function Stepper({
  value,
  min,
  max,
  unit,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (n: number) => void;
}) {
  const btn =
    "grid h-8 w-8 place-items-center rounded-lg bg-stone-100 text-base font-bold text-slate-600 hover:bg-stone-200 disabled:opacity-30 dark:bg-white/10 dark:text-slate-200";
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="−"
        className={btn}
      >
        −
      </button>
      <span className="min-w-18 text-center text-sm font-bold tabular-nums">
        {value} {unit}
      </span>
      <button
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="+"
        className={btn}
      >
        +
      </button>
    </div>
  );
}

export function SettingRow({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{title}</p>
        {desc && <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>}
      </div>
      <div className="max-w-full shrink-0">{children}</div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex shrink-0 rounded-xl bg-stone-100 p-0.5 text-xs font-bold dark:bg-white/10">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={`rounded-[10px] px-3 py-1.5 transition ${value === o.id ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-300"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsModal({
  settings,
  onChange,
  cats,
  tasks,
  onAddCat,
  onDeleteCat,
  ctl,
  hasSamples,
  onClearSamples,
  onExport,
  onImport,
  onClose,
}: {
  settings: Settings;
  onChange: (p: Partial<Settings>) => void;
  cats: CatDef[];
  tasks: Task[];
  onAddCat: (c: CatDef) => void;
  onDeleteCat: (name: string) => void;
  ctl: AppCtl;
  hasSamples: boolean;
  onClearSamples: () => void;
  onExport: () => void;
  onImport: (d: BackupData) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState<SettingsTab>("priority");
  const [pending, setPending] = useState<BackupData | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEsc(onClose);

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: "priority", label: t("Prioritas") },
    { id: "workflow", label: t("Beban & Alur Kerja") },
    { id: "dashboard", label: t("Dashboard & Kategori") },
    { id: "data", label: t("Akun & Data") },
  ];
  const sortOpts: { id: SortKey; label: string }[] = [
    { id: "smart", label: t("Prioritas Cerdas (Default)") },
    { id: "deadline", label: t("Deadline Terdekat") },
    { id: "urgency", label: t("Urgensi Tertinggi") },
    { id: "newest", label: t("Terbaru") },
  ];
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    setMsg(null);
    const data = parseBackup(await f.text());
    if (!data) {
      setPending(null);
      setMsg({
        ok: false,
        text: t("File tidak valid. Pastikan ini file cadangan JSON dari Tickly."),
      });
      return;
    }
    setPending(data);
    if (fileRef.current) fileRef.current.value = "";
  };
  const sample = (ok: boolean) => (ok ? "text-sky-600 dark:text-sky-300" : "text-rose-500");

  return (
    <div className="fixed inset-0 z-55 grid place-items-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal
        aria-label={t("Pengaturan")}
        className="anim-pop relative flex max-h-[88vh] w-full min-w-0 max-w-2xl flex-col rounded-3xl border border-stone-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-800"
      >
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="text-xl font-extrabold">{t("Pengaturan")}</h2>
          <button
            onClick={onClose}
            aria-label={t("Tutup")}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 dark:hover:bg-white/10"
          >
            <Icon d={ICONS.x} />
          </button>
        </div>
        <p className="px-6 text-xs text-slate-400">{t("Perubahan tersimpan otomatis.")}</p>
        <div
          role="tablist"
          className="mx-6 mt-3 grid min-w-0 grid-cols-2 gap-1 rounded-2xl bg-stone-100 p-1 text-sm font-bold sm:grid-cols-4 dark:bg-slate-900/50"
        >
          {tabs.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setTab(x.id)}
              className={`min-h-11 w-full min-w-0 whitespace-normal break-words rounded-xl px-2 py-2 text-center text-xs leading-tight transition sm:text-sm ${tab === x.id ? "bg-white shadow-sm dark:bg-slate-700" : "text-slate-500 dark:text-slate-300"}`}
            >
              {x.label}
            </button>
          ))}
        </div>

        <div className="min-w-0 flex-1 divide-y divide-stone-100 overflow-y-auto px-5 pb-5 pt-1 sm:px-6 sm:pb-6 dark:divide-white/5">
          {tab === "priority" && (
            <>
              <SettingRow
                title={t("Batas hari deadline mepet")}
                desc={t(
                  "Task dengan deadline dalam {n} hari dianggap mepet. Dipakai untuk metrik Mepet, filter Deadline Dekat, beban, dan saran AI.",
                  { n: settings.nearDays },
                )}
              >
                <Stepper
                  value={settings.nearDays}
                  min={1}
                  max={4}
                  unit={t("hari")}
                  onChange={(n) => onChange({ nearDays: n })}
                />
              </SettingRow>
              <SettingRow
                title={t("Auto-eskalasi urgensi")}
                desc={t(
                  "Urgensi naik otomatis saat deadline mendekat: +1 level dalam batas mepet, +2 level jika kurang dari 24 jam atau terlambat.",
                )}
              >
                <Toggle
                  on={settings.autoEscalate}
                  onChange={(v) => onChange({ autoEscalate: v })}
                  label={t("Auto-eskalasi urgensi")}
                />
              </SettingRow>
              <SettingRow title={t("Urutan default")} desc={t("Dipakai saat daftar task dibuka.")}>
                <select
                  value={settings.defaultSort}
                  onChange={(e) => onChange({ defaultSort: e.target.value as SortKey })}
                  aria-label={t("Urutan default")}
                  className="max-w-48 rounded-xl border border-stone-200 bg-transparent px-3 py-2 text-sm font-medium outline-none focus:border-orange-300 dark:border-white/10 dark:bg-slate-800"
                >
                  {sortOpts.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </SettingRow>
            </>
          )}

          {tab === "workflow" && (
            <>
              <SettingRow
                title={t("Batas beban harian")}
                desc={t(
                  "Perkiraan jam kerja fokus yang wajar per hari. Dipakai untuk peringatan, tab Rencana 7 Hari, dan saran AI.",
                )}
              >
                <Stepper
                  value={settings.dailyCap}
                  min={2}
                  max={12}
                  unit={t("jam")}
                  onChange={(n) => onChange({ dailyCap: n })}
                />
              </SettingRow>
              <SettingRow
                title={t("Jumlah item Fokus Utama")}
                desc={t("Berapa item yang tampil di panel Fokus Utama (default 3).")}
              >
                <Stepper
                  value={settings.focusSlots}
                  min={1}
                  max={5}
                  unit={t("item")}
                  onChange={(n) => onChange({ focusSlots: n })}
                />
              </SettingRow>
              <SettingRow
                title={t("Peringatan sub-task sebelum selesai")}
                desc={t("Tampilkan dialog jika task masih punya sub-task yang belum dicentang.")}
              >
                <Toggle
                  on={settings.subtaskWarn}
                  onChange={(v) => onChange({ subtaskWarn: v })}
                  label={t("Peringatan sub-task sebelum selesai")}
                />
              </SettingRow>
            </>
          )}

          {tab === "dashboard" && (
            <DashboardCatTab
              settings={settings}
              onChange={onChange}
              cats={cats}
              ctl={ctl}
              categoryContent={
                <CategoryManager
                  cats={cats}
                  tasks={tasks}
                  onAdd={onAddCat}
                  onDelete={onDeleteCat}
                />
              }
            />
          )}

          {tab === "data" && (
            <>
              <SettingRow
                title={t("Status akun")}
                desc={
                  ctl.user
                    ? t("Masuk sebagai {name} ({email})", {
                        name: ctl.user.name,
                        email: ctl.user.email,
                      })
                    : t("Mode tamu: data tersimpan di browser ini.")
                }
              >
                {ctl.user ? (
                  <button
                    onClick={() => {
                      ctl.onLogout();
                      onClose();
                    }}
                    className="shrink-0 rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-bold hover:bg-stone-100 dark:border-white/20 dark:hover:bg-white/10"
                  >
                    {t("Keluar")}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      ctl.onLogin();
                      onClose();
                    }}
                    className="shrink-0 rounded-xl bg-orange-400 px-3.5 py-2 text-sm font-bold text-white hover:bg-orange-500"
                  >
                    {t("Login / Register")}
                  </button>
                )}
              </SettingRow>
              <SettingRow
                title={t("Data contoh")}
                desc={
                  hasSamples ? t("Hapus semua task contoh bawaan.") : t("Tidak ada data contoh.")
                }
              >
                <button
                  onClick={onClearSamples}
                  disabled={!hasSamples}
                  className="shrink-0 rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-bold hover:bg-stone-100 disabled:opacity-40 dark:border-white/20 dark:hover:bg-white/10"
                >
                  {t("Hapus Semua Contoh")}
                </button>
              </SettingRow>
              <div className="py-3.5">
                <p className="text-sm font-bold">{t("Cadangan data")}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {t(
                    "Ekspor semua task, kategori, chat AI, dan pengaturan ke file JSON, atau impor dari cadangan sebelumnya. Impor mengganti data saat ini.",
                  )}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      onExport();
                      setMsg({ ok: true, text: t("Cadangan diunduh.") });
                    }}
                    className="rounded-xl bg-orange-400 px-4 py-2 text-sm font-bold text-white hover:bg-orange-500"
                  >
                    {t("Export JSON")}
                  </button>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-bold hover:bg-stone-100 dark:border-white/20 dark:hover:bg-white/10"
                  >
                    {t("Import JSON")}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => readFile(e.target.files?.[0])}
                  />
                </div>
                {pending && (
                  <div className="anim-pop mt-3 rounded-xl bg-amber-100 p-3 text-sm dark:bg-amber-300/15">
                    <p className="font-semibold text-amber-800 dark:text-amber-200">
                      {t("Impor {n} task dan ganti data saat ini?", {
                        n: pending.tasks.length,
                      })}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => {
                          onImport(pending);
                          setPending(null);
                          setMsg({ ok: true, text: t("Impor berhasil.") });
                        }}
                        className="rounded-lg bg-orange-400 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500"
                      >
                        {t("Ya, ganti")}
                      </button>
                      <button
                        onClick={() => setPending(null)}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white/60 dark:text-slate-300"
                      >
                        {t("Batal")}
                      </button>
                    </div>
                  </div>
                )}
                {msg && (
                  <p className={`mt-2 text-xs font-semibold ${sample(msg.ok)}`}>{msg.text}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function CategoryManager({
  cats,
  tasks,
  onAdd,
  onDelete,
}: {
  cats: CatDef[];
  tasks: Task[];
  onAdd: (c: CatDef) => void;
  onDelete: (name: string) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [color, setColor] = useState<ColorKey>("fuchsia");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setError("Nama kategori wajib diisi.");
    if (n.length > 20) return setError("Maksimal 20 karakter.");
    if (cats.some((c) => c.name.toLowerCase() === n.toLowerCase()))
      return setError("Kategori itu sudah ada.");
    onAdd({ name: n, color, custom: true });
    setName("");
    setError("");
  };
  const usage = (n: string) => tasks.filter((x) => x.category === n).length;

  return (
    <div className="w-full min-w-0">
      <form onSubmit={submit} className="mt-4">
        <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder={t("Nama kategori baru")}
            className="w-full min-w-0 flex-1 rounded-xl border border-stone-200 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-orange-300 dark:border-white/10"
          />
          <button className="shrink-0 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-500">
            {t("Buat")}
          </button>
        </div>
        <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2.5">
          {COLOR_KEYS.map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setColor(k)}
              aria-label={t("Warna {c}", { c: k })}
              aria-pressed={color === k}
              className={`h-8 w-8 shrink-0 rounded-full ${COLORS[k].swatch} transition ${color === k ? "scale-110 ring-2 ring-slate-400 ring-offset-2 ring-offset-white dark:ring-offset-slate-800" : "opacity-70 hover:opacity-100"}`}
            />
          ))}
        </div>
        <p className="mt-3 min-w-0 text-xs text-slate-400">
          {t("Pratinjau:")}{" "}
          <span
            className={`ml-1 inline-block max-w-full truncate rounded-full px-2.5 py-0.5 font-semibold ${COLORS[color].badge}`}
          >
            {name.trim() || t("Nama kategori")}
          </span>
        </p>
        {error && <p className="mt-2 text-xs font-medium text-rose-500">{t(error)}</p>}
      </form>
      <ul className="mt-5 max-h-56 min-w-0 space-y-2 overflow-y-auto">
        {cats.map((c) => {
          const n = usage(c.name);
          return (
            <li
              key={c.name}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-stone-50 px-3.5 py-3 dark:bg-white/5"
            >
              <span
                className={`min-w-0 max-w-[60%] truncate rounded-full px-2.5 py-1 text-xs font-semibold ${COLORS[c.color].badge}`}
              >
                {t(c.name)}
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                {t("{n} task", { n })}
                {c.custom ? (
                  <button
                    disabled={n > 0}
                    onClick={() => onDelete(c.name)}
                    title={n > 0 ? t("Masih dipakai task") : t("Hapus kategori")}
                    aria-label={t("Hapus {c}", { c: c.name })}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-slate-400"
                  >
                    <Icon d={ICONS.trash} className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="w-10 shrink-0 text-center text-[10px] uppercase">
                    {t("bawaan")}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-400">
        {t("Kategori kustom hanya bisa dihapus jika tidak dipakai task.")}
      </p>
    </div>
  );
}

export function CategoryModal({
  cats,
  tasks,
  onClose,
  onAdd,
  onDelete,
}: {
  cats: CatDef[];
  tasks: Task[];
  onClose: () => void;
  onAdd: (c: CatDef) => void;
  onDelete: (name: string) => void;
}) {
  const { t } = useI18n();
  useEsc(onClose);
  return (
    <div className="fixed inset-0 z-60 grid place-items-center p-4">
      <div onClick={onClose} className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal
        className="anim-pop relative w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-slate-800"
      >
        <button
          onClick={onClose}
          aria-label={t("Tutup")}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 dark:hover:bg-white/10"
        >
          <Icon d={ICONS.x} />
        </button>
        <h2 className="text-xl font-extrabold">{t("Kelola Kategori")}</h2>
        <CategoryManager cats={cats} tasks={tasks} onAdd={onAdd} onDelete={onDelete} />
      </div>
    </div>
  );
}
