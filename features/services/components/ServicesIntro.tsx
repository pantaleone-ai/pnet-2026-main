import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ServicesIntro() {
  return (
    <section
      aria-label="Services overview"
      className="px-6 pt-8 pb-14 md:pt-10 md:pb-20"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <p className="text-lg/8 text-pretty text-foreground/80">
          We identify where businesses lose time, money, and capacity — then
          engineer the AI agents, workflows, integrations, and software to
          change that.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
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
            <Link href="#built">Explore what we’ve built</Link>
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Free 30-minute scoping conversation. Bring one workflow; we scope it
          or rule it out.
        </p>
      </div>
    </section>
  );
}
