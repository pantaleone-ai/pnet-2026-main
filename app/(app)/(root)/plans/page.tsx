import type { Metadata } from "next";
import Link from "next/link";

import Heading from "@/components/HeadingTitle";
import SeparatorHorizontal from "@/components/SeparatorHorizontal";
import { TRIAL_DAYS } from "@/config/plans";
import PricingSection from "../custom-business-chatbot/PricingSection";

export const dynamic = "force-static";

/**
 * Plan selection between the landing page and signup. Funnel-only step:
 * kept out of the index. Preserves the `website` param into signup.
 */
export const metadata: Metadata = {
  title: "Choose your plan | Pantaleone",
  description:
    "Pick a Business Chatbot plan. Every plan starts with a 3-day free trial — card required, cancel anytime before day 3.",
  robots: { index: false, follow: false },
};

export default async function PlansPage({
  searchParams,
}: {
  searchParams?: Promise<{ website?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = params?.website;
  const website =
    typeof raw === "string" && raw.trim() ? raw.trim().slice(0, 253) : undefined;

  return (
    <>
      <SeparatorHorizontal borderTop={false} />
      <main className="mx-auto flex flex-col">
        <Heading
          title="Choose your plan"
          textStyleClassName="text-3xl font-semibold md:text-4xl"
          gridId="grid-plans"
          as="h1"
        />
        <SeparatorHorizontal short={true} />
        <div className="mx-auto max-w-6xl px-6 pb-16">
          <p className="text-center text-muted-foreground mb-8">
            {website ? (
              <>
                For <span className="font-medium text-foreground">{website}</span> —
                every plan starts with a {TRIAL_DAYS}-day free trial. Card required at
                checkout; cancel anytime before day {TRIAL_DAYS} and pay nothing.
              </>
            ) : (
              <>
                Every plan starts with a {TRIAL_DAYS}-day free trial. Card required at
                checkout; cancel anytime before day {TRIAL_DAYS} and pay nothing.
              </>
            )}
          </p>
          <PricingSection website={website} />
          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
      </main>
      <SeparatorHorizontal short={true} />
      <SeparatorHorizontal borderBottom={false} />
    </>
  );
}
