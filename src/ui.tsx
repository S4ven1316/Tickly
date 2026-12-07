import type { CatDef, ColorKey, Urgency } from "./lib";

export const URGENCY: Record<Urgency, { label: string; badge: string; dot: string; chip: string }> = {
  urgent: {
    label: "Urgent",
    
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300",
    dot: "bg-rose-400",
    chip: "border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-400/50 dark:bg-rose-400/15 dark:text-rose-200",
  },
  sedang: {
    label: "Sedang",
    
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-300/15 dark:text-amber-200",
    dot: "bg-amber-400",
    chip: "border-amber-300 bg-amber-100 text-amber-700 dark:border-amber-300/50 dark:bg-amber-300/15 dark:text-amber-200",
  },
  santai: {
    label: "Santai",
    
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    dot: "bg-sky-400",
    chip: "border-sky-300 bg-sky-100 text-sky-700 dark:border-sky-400/50 dark:bg-sky-400/15 dark:text-sky-200",
  },
};


export const TONE: Record<string, string> = {
  late: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
  soon: "bg-amber-100 text-amber-700 dark:bg-amber-300/15 dark:text-amber-200",
  ok: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
  muted: "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400",
};


export const COLORS: Record<ColorKey, { badge: string; swatch: string }> = {
  sky: { badge: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300", swatch: "bg-sky-400" },
  violet: { badge: "bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300", swatch: "bg-violet-400" },
  indigo: { badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300", swatch: "bg-indigo-400" },
  pink: { badge: "bg-pink-100 text-pink-700 dark:bg-pink-400/15 dark:text-pink-300", swatch: "bg-pink-400" },
  yellow: { badge: "bg-yellow-100 text-yellow-700 dark:bg-yellow-300/15 dark:text-yellow-300", swatch: "bg-yellow-300" },
  rose: { badge: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300", swatch: "bg-rose-400" },
  orange: { badge: "bg-orange-100 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300", swatch: "bg-orange-400" },
  fuchsia: { badge: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-400/15 dark:text-fuchsia-300", swatch: "bg-fuchsia-400" },
};
export const catBadge = (cats: CatDef[], name: string | null) => {
  const c = cats.find((x) => x.name === name);
  return c ? COLORS[c.color].badge : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300";
};
export type { Urgency };

/* ---------- Icons ---------- */
export const Icon = ({ d, className = "h-4 w-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d={d} />
  </svg>
);
export const ICONS = {
  sun: "M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M17.7 6.3l1.4-1.4M4.9 19.1l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  flame: "M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 2 2-1-3 0-6 1-8z",
  note: "M4 4h16v12H8l-4 4z",
  x: "M6 6l12 12M18 6 6 18",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  user: "M20 21a8 8 0 0 0-16 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  logout: "M9 21H5V3h4M16 17l5-5-5-5M21 12H9",
  star: "M12 3l2.7 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z",
  settings: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  chevron: "M6 9l6 6 6-6",
};


/* Maskot rubah. `className` mengatur warna kepala (currentColor); mata & hidung memakai `accent`.
 * mood: happy (default), cheer (mata tersenyum), sleepy (mata terpejam). */
export const FoxFace = ({ className = "h-6 w-6", accent = "#26130A", mood = "happy" }: { className?: string; accent?: string; mood?: "happy" | "cheer" | "sleepy" }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <path fill="currentColor" d="M2.5 2.8 8 6.2h8l5.5-3.4c.5 3 .5 6.6-.6 9.6C19.3 16.8 16 21 12 21s-7.3-4.2-8.9-8.6C2 9.4 2 5.8 2.5 2.8z" />
    <path fill={accent} fillOpacity=".18" d="M12 21c-2.5 0-4.8-1.700-6.300-4.200L12 12.500l6.300 4.300C16.800 19.300 14.500 21 12 21z" />
    {mood === "happy" && (<><circle cx="8.600" cy="11" r="1.100" fill={accent} /><circle cx="15.400" cy="11" r="1.100" fill={accent} /></>)}
    {mood === "cheer" && <path d="M7.200 11.600q1.400-2 2.800 0M14 11.600q1.400-2 2.800 0" fill="none" stroke={accent} strokeWidth="1.300" strokeLinecap="round" />}
    {mood === "sleepy" && <path d="M7.400 11h2.400M14.200 11h2.400" fill="none" stroke={accent} strokeWidth="1.300" strokeLinecap="round" />}
    <path fill={accent} d="M10.600 15.300h2.800L12 16.900z" />
  </svg>
);
