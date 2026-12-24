import { PROCESS_STEPS } from "@/features/services/data";
import SectionShell from "./SectionShell";

export default function DeliverySection() {
  return (
    <SectionShell
      id="process"
      eyebrow="How we work"
      title="An engineering lifecycle, not a sequence of workshops."
      intro="Each stage ends with something concrete. If the economics do not justify a build, the lifecycle stops at Discover."
    >
      <ol>
        {PROCESS_STEPS.map((step) => (
          <li
            key={step.index}
            className="grid gap-3 border-t border-border py-6 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[2.5rem_minmax(0,1fr)]"
          >
            <span
              aria-hidden="true"
              className="font-mono text-sm text-muted-foreground"
            >
              {step.index}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-foreground">
                {step.name}
              </h3>
              <p className="mt-2 text-sm/6 text-foreground/80">
                {step.description}
              </p>
              <p className="mt-2 text-sm/6 text-muted-foreground">
                <span className="font-medium text-foreground">Output:</span>{" "}
                {step.output}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </SectionShell>
  );
}
