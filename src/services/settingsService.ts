import type { CatDef, Settings } from "../lib";
import type { Lang } from "../lib";
import { DEFAULT_CATEGORIES } from "../data/initialData";
import { normalizeSettings } from "../data/settings";
import { requireSupabase } from "../lib/supabaseClient";

const COLOR_TO_HEX: Record<CatDef["color"], string> = {
  orange: "#F06D1D",
  sky: "#3A86FF",
  rose: "#FF5E5B",
  yellow: "#FFD166",
  pink: "#FBB66B",
  violet: "#8B5CF6",
  indigo: "#4F46E5",
  fuchsia: "#D946EF",
};
const HEX_TO_COLOR = Object.fromEntries(
  Object.entries(COLOR_TO_HEX).map(([key, value]) => [value.toLowerCase(), key]),
) as Record<string, CatDef["color"]>;
type CategoryRow = { name: string; color: string; is_default: boolean };

export async function loadSettings(userId: string): Promise<{
  settings: Settings;
  categories: CatDef[];
  language: Lang;
  theme: "light" | "dark";
}> {
  const client = requireSupabase();
  const [{ data: profile, error: profileError }, { data: rows, error: categoryError }] = await Promise.all([
    client.from("profiles").select("*").eq("id", userId).maybeSingle(),
    client.from("categories").select("name,color,is_default").eq("user_id", userId).order("created_at"),
  ]);
  if (profileError) throw profileError;
  if (categoryError) throw categoryError;
  const settings = normalizeSettings(profile ? {
    nearDays: profile.urgent_days_threshold,
    autoEscalate: profile.auto_escalation_enabled,
    defaultSort: profile.default_sort,
    dailyCap: profile.daily_load_cap,
    focusSlots: profile.top_focus_count,
    subtaskWarn: profile.subtask_warning_enabled,
    metrics: profile.dashboard_metrics,
  } : undefined);
  const categoryRows = (rows ?? []) as CategoryRow[];
  const categories = categoryRows.length
    ? categoryRows.map((row) => ({
        name: row.name,
        color: HEX_TO_COLOR[row.color.toLowerCase()] ?? "yellow",
        custom: !row.is_default,
      }))
    : DEFAULT_CATEGORIES;
  return {
    settings,
    categories,
    language: profile?.language === "en" ? "en" : "id",
    theme: profile?.theme === "dark" ? "dark" : "light",
  };
}

export async function saveSettings(
  userId: string,
  settings: Settings,
  displayName?: string,
  preferences?: { language: Lang; theme: "light" | "dark" },
) {
  const { error } = await requireSupabase().from("profiles").upsert({
    id: userId,
    ...(displayName ? { display_name: displayName } : {}),
    ...(preferences ? { language: preferences.language, theme: preferences.theme } : {}),
    urgent_days_threshold: settings.nearDays,
    auto_escalation_enabled: settings.autoEscalate,
    default_sort: settings.defaultSort,
    daily_load_cap: settings.dailyCap,
    top_focus_count: settings.focusSlots,
    subtask_warning_enabled: settings.subtaskWarn,
    dashboard_metrics: settings.metrics,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function saveCategories(userId: string, categories: CatDef[]) {
  const client = requireSupabase();
  const rows = categories.map((category) => ({
    user_id: userId,
    name: category.name,
    color: COLOR_TO_HEX[category.color],
    is_default: !category.custom,
  }));
  if (rows.length) {
    const { error } = await client.from("categories").upsert(rows, { onConflict: "user_id,name" });
    if (error) throw error;
  }
  const names = categories.map((category) => category.name);
  let query = client.from("categories").delete().eq("user_id", userId);
  if (names.length) query = query.not("name", "in", `(${names.map((name) => `"${name.replace(/"/g, '""')}"`).join(",")})`);
  const { error } = await query;
  if (error) throw error;
}
