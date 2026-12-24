import Link from "next/link";

import { CAPABILITIES } from "@/features/services/data";
import SectionShell from "./SectionShell";

export default function CapabilitiesSection() {
  return (
    <SectionShell
      id="capabilities"
      eyebrow="What we engineer"
      title="Four capabilities. One engineering standard."
      intro="We start with the business problem, then choose the smallest system that solves it — an agent, a workflow, an integration, or purpose-built software."
    >
      <ol className="divide-y divide-border border-y border-border">
        {CAPABILITIES.map((capability) => (
          <li
            key={capability.id}
            className="grid gap-3 py-6 first:pt-0 last:pb-0 sm:grid-cols-[2.5rem_minmax(0,1fr)]"
          >
            <span
              aria-hidden="true"
              className="font-mono text-sm text-muted-foreground"
            >
              {capability.index}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-foreground">
                {capability.name}
              </h3>
              <p className="mt-2 text-sm/6 text-foreground/80">
                {capability.summary}
              </p>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                    Business problem
                  </dt>
                  <dd className="mt-1 text-sm/6 text-foreground/80">
                    {capability.problem}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                    {capability.exampleLabel}
                  </dt>
                  <dd className="mt-1 text-sm/6 text-foreground/80">
                    {capability.example}
                  </dd>
                </div>
              </dl>
              {capability.productionNote ? (
                <p className="mt-4 border-l-2 border-border pl-3 text-sm/6 text-muted-foreground">
                  {capability.productionNote}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                <Link
                  href={capability.resource.href}
                  className="font-medium underline underline-offset-4"
                >
                  {capability.resource.label} →
                </Link>
                <Link
                  href={capability.contact.href}
                  className="text-muted-foreground underline underline-offset-4"
                >
                  {capability.contact.label}
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}
