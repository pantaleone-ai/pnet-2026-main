import { ChevronDownIcon } from "lucide-react";

import { SERVICES_FAQS } from "@/features/services/data";
import SectionShell from "./SectionShell";

export default function FaqSection() {
  return (
    <SectionShell
      id="faq"
      eyebrow="FAQ"
      title="Commercial and implementation questions."
    >
      <div className="border-y border-border">
        {SERVICES_FAQS.map((faq) => (
          <details
            key={faq.question}
            className="group border-b border-border last:border-b-0"
          >
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <ChevronDownIcon
                aria-hidden="true"
                className="pointer-events-none mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <p className="pb-5 pr-8 text-sm/6 text-muted-foreground">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}
