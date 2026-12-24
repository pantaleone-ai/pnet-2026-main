import { Button } from "@/components/ui/button";
import Link from "next/link";

import { ENGAGEMENTS } from "@/features/services/data";
import SectionShell from "./SectionShell";

export default function EngagementSection() {
  return (
    <SectionShell
      id="engagements"
      eyebrow="How to engage"
      title="Start where the problem is."
      intro="A free scoping conversation is not the paid Workflow Assessment. The assessment is the recommended starting point when the opportunity is unclear — not a prerequisite when the scope is already defined."
    >
      <div className="mb-8 space-y-2 border-l-2 border-foreground/20 pl-4 text-sm/6 text-muted-foreground">
        <p>
          <strong className="font-medium text-foreground">
            Free 30-minute scoping conversation.
          </strong>{" "}
          Bring one workflow. We scope it or rule it out.{" "}
          <Link
            href="/contact?intent=business-problem"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Book a working session
          </Link>
          .
        </p>
        <p>
          <strong className="font-medium text-foreground">
            Paid Workflow Assessment.
          </strong>{" "}
          Two weeks on one process with a ranked build list and time costs.
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        {ENGAGEMENTS.map((engagement) => (
          <article
            key={engagement.id}
            className="grid gap-5 py-8 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="font-mono text-xs text-muted-foreground"
                >
                  {engagement.index}
                </span>
                {engagement.badge ? (
                  <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
                    {engagement.badge}
                  </span>
                ) : null}
              </div>
              <h3 className="mt-2 text-lg font-semibold text-foreground">
                {engagement.name}
              </h3>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold tabular-nums text-foreground">
                  {engagement.price}
                </span>
                <span className="text-sm text-muted-foreground">
                  / {engagement.period}
                </span>
              </p>
              <p className="mt-3 text-sm/6 text-muted-foreground">
                {engagement.bestFor}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-sm/6 text-foreground/80">
                {engagement.description}
              </p>
              <ul className="mt-4 grid gap-2 text-sm/6 text-foreground/80 sm:grid-cols-2">
                {engagement.scope.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="text-muted-foreground">
                      —
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                <Button
                  asChild
                  className="min-h-11"
                  variant={engagement.featured ? "default" : "outline"}
                >
                  <Link href={engagement.cta.href}>{engagement.cta.label}</Link>
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
