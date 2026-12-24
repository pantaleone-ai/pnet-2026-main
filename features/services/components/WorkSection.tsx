import Image from "next/image";
import Link from "next/link";

import TrackedCta from "@/components/TrackedCta";
import { WORK_EXAMPLES, type WorkExample } from "@/features/services/data";
import SectionShell from "./SectionShell";

function WorkLink({ example }: { example: WorkExample }) {
  const className = "text-sm font-medium underline underline-offset-4";

  if (example.link.external) {
    return (
      <TrackedCta
        href={example.link.href}
        ctaType="outbound-product"
        ctaLabel={example.name}
        className={className}
      >
        {example.link.label} →
      </TrackedCta>
    );
  }

  return (
    <Link href={example.link.href} className={className}>
      {example.link.label} →
    </Link>
  );
}

function WorkVisual({ example }: { example: WorkExample }) {
  if (example.image) {
    return (
      <div className="relative aspect-[16/10] overflow-hidden border border-border bg-muted/20">
        <Image
          src={example.image.src}
          alt={example.image.alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-[16/10] flex-col justify-between border border-border bg-muted/30 p-5">
      <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
        {example.origin}
      </p>
      <p className="font-mono text-sm/6 text-foreground/80">
        {example.diagram}
      </p>
    </div>
  );
}

export default function WorkSection() {
  return (
    <SectionShell
      id="built"
      eyebrow="Built, not just proposed"
      title="Working systems, labeled by what they are."
      intro="Live products and open blueprints from current Pantaleone work. No client names or revenue claims are attached to them, and none are presented as case studies."
    >
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2">
        {WORK_EXAMPLES.map((example) => (
          <article key={example.id} className="flex min-w-0 flex-col">
            <WorkVisual example={example} />
            <p className="mt-4 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
              {example.kind}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-foreground">
              {example.name}
            </h3>
            <dl className="mt-3 space-y-3 text-sm/6">
              <div>
                <dt className="font-medium text-foreground">
                  What was engineered
                </dt>
                <dd className="text-foreground/80">{example.engineered}</dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">Challenge</dt>
                <dd className="text-foreground/80">{example.challenge}</dd>
              </div>
              <div>
                <dt className="font-medium text-foreground">
                  What it demonstrates
                </dt>
                <dd className="text-foreground/80">{example.demonstrates}</dd>
              </div>
            </dl>
            <div className="mt-4">
              <WorkLink example={example} />
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
