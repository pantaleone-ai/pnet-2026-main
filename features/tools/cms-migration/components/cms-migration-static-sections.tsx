import Link from "next/link";

import { Button } from "@/components/ui/button";

import { CMS_MIGRATION_PAGE } from "../content";
import type { CmsMigrationExample } from "../example";

function SectionHeading({
  id,
  heading,
  intro,
}: {
  id: string;
  heading: string;
  intro?: string;
}) {
  return (
    <div className="max-w-3xl">
      <h2
        id={`${id}-heading`}
        className="text-2xl font-semibold tracking-tight text-foreground"
      >
        {heading}
      </h2>
      {intro ? (
        <p className="mt-2 text-sm/6 text-muted-foreground">{intro}</p>
      ) : null}
    </div>
  );
}

function ConversionExample({ example }: { example: CmsMigrationExample }) {
  const { example: copy } = CMS_MIGRATION_PAGE;
  const warnings = example.diagnostics.filter(
    (diagnostic) => diagnostic.severity === "warning",
  );

  return (
    <>
      <SectionHeading id={copy.id} heading={copy.heading} intro={copy.intro} />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <figure className="min-w-0">
          <figcaption className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            {copy.sourceLabel} · {example.sourceLabel}
          </figcaption>
          <pre className="mt-2 max-h-[29rem] overflow-auto rounded-lg border border-edge bg-muted/30 p-4 font-mono text-[11px] leading-5 whitespace-pre">
            <code>{example.source}</code>
          </pre>
        </figure>
        <figure className="min-w-0">
          <figcaption className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
            {copy.outputLabel} · {example.outputPath}
          </figcaption>
          <pre className="mt-2 max-h-[29rem] overflow-auto rounded-lg border border-edge bg-muted/30 p-4 font-mono text-[11px] leading-5 whitespace-pre">
            <code>{example.output}</code>
          </pre>
        </figure>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">Preserved in this example</h3>
          <dl className="mt-3 space-y-3 text-sm">
            {copy.preservedFields.map((field) => (
              <div key={field.label}>
                <dt className="font-medium">{field.label}</dt>
                <dd className="mt-0.5 text-muted-foreground">{field.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-sm font-semibold">
            Why this run has {warnings.length}{" "}
            {warnings.length === 1 ? "warning" : "warnings"}
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            {warnings.map((diagnostic, index) => (
              <li key={`${diagnostic.code}-${String(index)}`} className="flex gap-2">
                <span className="mt-1 font-mono text-[10px] text-muted-foreground uppercase">
                  {diagnostic.severity}
                </span>
                <span>
                  <span className="font-mono text-xs">{diagnostic.code}</span>
                  <span className="mt-0.5 block text-muted-foreground">
                    {diagnostic.message}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">{copy.note}</p>
        </div>
      </div>
    </>
  );
}

export default function CmsMigrationStaticSections({
  example,
}: {
  example: CmsMigrationExample;
}) {
  const {
    sources,
    workflow,
    preservation,
    limitations,
    output,
    faq,
    services,
  } = CMS_MIGRATION_PAGE;

  return (
    <div className="space-y-14">
      <section
        id={sources.id}
        aria-labelledby={`${sources.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading
          id={sources.id}
          heading={sources.heading}
          intro={sources.intro}
        />
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {sources.items.map((source) => (
            <article key={source.id} className="border-t border-edge pt-4">
              <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                {source.format}
              </p>
              <h3 className="mt-1 text-base font-semibold">{source.label}</h3>
              <p className="mt-2 text-sm/6 text-foreground/80">
                {source.covers}
              </p>
              <p className="mt-2 text-sm/6 text-muted-foreground">
                {source.limits}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-5 max-w-3xl text-sm/6 text-muted-foreground">
          {sources.outputNote}
        </p>
        <p className="mt-2 max-w-3xl text-sm/6 text-muted-foreground">
          {sources.unsupportedNote}
        </p>
      </section>

      <section
        id={workflow.id}
        aria-labelledby={`${workflow.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading
          id={workflow.id}
          heading={workflow.heading}
          intro={workflow.intro}
        />
        <ol className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
          {workflow.steps.map((step, index) => (
            <li key={step.name} className="border-t border-edge pt-3">
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-1 text-sm font-semibold">{step.name}</h3>
              <p className="mt-1.5 text-sm/6 text-muted-foreground">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id={CMS_MIGRATION_PAGE.example.id}
        aria-labelledby={`${CMS_MIGRATION_PAGE.example.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <ConversionExample example={example} />
      </section>

      <section
        id={preservation.id}
        aria-labelledby={`${preservation.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading
          id={preservation.id}
          heading={preservation.heading}
          intro={preservation.intro}
        />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-edge">
                <th scope="col" className="w-44 py-2 pr-4 font-medium">
                  Area
                </th>
                <th scope="col" className="py-2 font-medium">
                  What is kept
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {preservation.rows.map((row) => (
                <tr key={row.area}>
                  <th scope="row" className="py-3 pr-4 align-top font-medium">
                    {row.area}
                  </th>
                  <td className="py-3 align-top text-muted-foreground">
                    {row.text}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        id={limitations.id}
        aria-labelledby={`${limitations.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading
          id={limitations.id}
          heading={limitations.heading}
          intro={limitations.intro}
        />
        <div className="mt-6 grid gap-x-8 gap-y-5 md:grid-cols-2">
          {limitations.items.map((item) => (
            <div key={item.title}>
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm/6 text-muted-foreground">
                {item.text}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-7 border-t border-edge pt-5">
          <h3 className="text-sm font-semibold">{limitations.excludedHeading}</h3>
          <ul className="mt-2 grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
            {limitations.excluded.map((item) => (
              <li key={item}>— {item}</li>
            ))}
          </ul>
          <p className="mt-4 max-w-3xl text-sm/6 text-muted-foreground">
            {limitations.note}
          </p>
        </div>
      </section>

      <section
        id={output.id}
        aria-labelledby={`${output.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading
          id={output.id}
          heading={output.heading}
          intro={output.intro}
        />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
          <pre className="overflow-x-auto rounded-lg border border-edge bg-muted/30 p-4 font-mono text-xs leading-6">
            <code>{output.tree.join("\n")}</code>
          </pre>
          <div>
            <h3 className="text-sm font-semibold">Integrating with Next.js</h3>
            <ol className="mt-3 space-y-3 text-sm/6 text-muted-foreground">
              {output.integration.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="font-mono text-xs text-foreground tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm/6 text-muted-foreground">
              {output.note}
            </p>
          </div>
        </div>
      </section>

      <section
        id={faq.id}
        aria-labelledby={`${faq.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <SectionHeading id={faq.id} heading={faq.heading} />
        <div className="mt-4 max-w-3xl">
          {faq.items.map((item) => (
            <details key={item.question} className="border-b border-edge py-4">
              <summary className="cursor-pointer text-sm font-medium">
                {item.question}
              </summary>
              <p className="mt-2 pr-4 text-sm/6 text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section
        id={services.id}
        aria-labelledby={`${services.id}-heading`}
        className="border-t border-edge pt-8"
      >
        <div className="max-w-3xl">
          <h2
            id={`${services.id}-heading`}
            className="text-2xl font-semibold tracking-tight"
          >
            {services.heading}
          </h2>
          <p className="mt-2 text-sm/6 text-muted-foreground">
            {services.body}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {services.links.map((link, index) => (
              <Button
                key={link.href}
                asChild
                variant={index === 0 ? "default" : "outline"}
              >
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
            <Link
              href={services.appsLink.href}
              className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {services.appsLink.label}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
