import { STANDARDS } from "@/features/services/data";
import SectionShell from "./SectionShell";

export default function StandardsSection() {
  return (
    <SectionShell
      id="standards"
      eyebrow="Technical and operational standards"
      title="Production systems have to be measurable, maintainable, and operable."
      intro="These are the default expectations on every build, not add-ons."
    >
      <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {STANDARDS.map((standard) => (
          <div key={standard.title} className="border-t border-border pt-4">
            <dt className="text-base font-semibold text-foreground">
              {standard.title}
            </dt>
            <dd className="mt-1.5 text-sm/6 text-muted-foreground">
              {standard.description}
            </dd>
          </div>
        ))}
      </dl>
    </SectionShell>
  );
}
