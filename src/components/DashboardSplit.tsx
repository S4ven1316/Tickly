import type { ReactNode } from "react";

export function DashboardSplit({
  ariaLabel,
  children,
}: {
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-5 grid min-w-0 gap-4 lg:grid-cols-5" aria-label={ariaLabel}>
      {children}
    </section>
  );
}
