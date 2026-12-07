import type { CatDef, ColorKey, Settings } from "../lib";

export const DEFAULT_SETTINGS: Settings = {
  nearDays: 2,
  autoEscalate: true,
  defaultSort: "smart",
  dailyCap: 5,
  focusSlots: 3,
  subtaskWarn: true,
  metrics: ["active", "urgent", "mepet", "done"],
};

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

export function normalizeSettings(
  settings: Partial<Settings> | undefined,
  fallbackCap?: number,
): Settings {
  const merged = {
    ...DEFAULT_SETTINGS,
    ...(fallbackCap ? { dailyCap: fallbackCap } : {}),
    ...(settings ?? {}),
  };
  return {
    nearDays: clamp(merged.nearDays, 1, 4, 2),
    autoEscalate: !!merged.autoEscalate,
    defaultSort: (["smart", "deadline", "urgency", "newest"] as const).includes(merged.defaultSort)
      ? merged.defaultSort
      : "smart",
    dailyCap: clamp(merged.dailyCap, 2, 12, 5),
    focusSlots: clamp(merged.focusSlots, 1, 5, 3),
    subtaskWarn: merged.subtaskWarn !== false,
    metrics: Array.isArray(merged.metrics)
      ? merged.metrics.filter((metric) => typeof metric === "string")
      : DEFAULT_SETTINGS.metrics,
  };
}

const COLOR_KEYS: ColorKey[] = [
  "sky",
  "violet",
  "indigo",
  "pink",
  "yellow",
  "rose",
  "orange",
  "fuchsia",
];

export const fixColor = (category: CatDef): CatDef =>
  COLOR_KEYS.includes(category.color) ? category : { ...category, color: "yellow" };
