import type { ReactNode } from "react";

interface SectionShellProps {
  id: string;
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}

/**
 * Shared editorial section layout for /services: section label + heading in
 * the left column, content in the wider right column on desktop.
 */
export default function SectionShell({
  id,
  eyebrow,
  title,
  intro,
  children,
}: SectionShellProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="border-t border-border text-left"
    >
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-6 py-14 md:py-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.65fr)] lg:gap-12">
        <header>
          <p className="font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            {title}
          </h2>
          {intro ? (
            <p className="mt-3 text-base/7 text-muted-foreground">{intro}</p>
          ) : null}
        </header>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
