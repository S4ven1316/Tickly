import { EN } from "./data/translations";
export { EN } from "./data/translations";
import { createContext, useContext } from "react";
import type { Lang } from "./lib";

export const LANG_KEY = "taskly.lang";
export type TFn = (id: string, vars?: Record<string, string | number>) => string;
export const I18nContext = createContext<{ lang: Lang; t: TFn }>({ lang: "id", t: (s) => s });
export const useI18n = () => useContext(I18nContext);

/* Kunci = teks Indonesia (bahasa dasar). Teks yang tidak ada di kamus (mis. nama kategori kustom) tampil apa adanya. */

