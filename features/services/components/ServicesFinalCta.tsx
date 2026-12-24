import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ServicesFinalCta() {
  return (
    <section
      aria-labelledby="services-final-cta-heading"
      className="border-t border-border px-6 py-16 md:py-24"
    >
      <div className="mx-auto max-w-3xl text-center">
        <p className="font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">
          Start a conversation
        </p>
        <h2
          id="services-final-cta-heading"
          className="mt-3 text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
        >
          Bring us a difficult problem.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg/8 text-pretty text-foreground/80">
          If a process is expensive, repetitive, difficult to scale, or poorly
          served by existing software, let&apos;s determine what a better system
          would look like.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
            <Link href="/contact?intent=business-problem">
              Discuss a business problem
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
          >
            <Link href="/ai-blueprints">Explore our AI blueprints</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
