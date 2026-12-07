import { FoxFace, Icon, ICONS } from "../ui";
import { useI18n } from "../i18n";

export default function AiFloatingButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();

  return (
    <button
      onClick={onClick}
      aria-label={t("Tanya AI")}
      className="group fixed bottom-6 right-6 z-30 grid h-14 w-14 place-items-center rounded-full bg-orange-400 text-white shadow-lg shadow-fox-espresso/30 ring-[3px] ring-fox-espresso transition hover:-translate-y-1 hover:bg-orange-500 hover:shadow-xl dark:ring-white/20"
    >
      <FoxFace className="h-8 w-8 text-white" accent="#F06D1D" />
      <Icon
        d={ICONS.sparkle}
        className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-fox-honey p-0.5 text-fox-espresso"
      />
      <span className="pointer-events-none absolute right-16 whitespace-nowrap rounded-lg bg-fox-espresso px-2.5 py-1 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100">
        {t("Tanya AI")}
      </span>
    </button>
  );
}
