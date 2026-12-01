import { eq } from "drizzle-orm";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import Link from "next/link";

import { getDb } from "@/lib/db";
import {
  chatbots,
  organizationMembers,
  organizations,
  subscriptions,
} from "@/drizzle/schema";
import { getSession } from "@/lib/auth-session";
import {
  checkMessageAllowance,
  getBillingConfig,
  getEntitlement,
} from "@/lib/billing";
import {
  getChatPlan,
  isValidPlanId,
  TRIAL_DAYS,
  type BillingPeriod,
} from "@/config/plans";
import { CheckoutButton, PortalButton } from "./BillingButtons";

/**
 * Workspace overview: assistant status, plan + AI-reply usage (read from
 * the billing system — no independent calculation), trial state, and
 * the checkout entry point. Also handles the Stripe return
 * (?checkout=success|cancelled) with a plain-English notice.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{
    checkout?: string;
    plan?: string;
    billing?: string;
    website?: string;
  }>;
}) {
  const session = await getSession();
  if (!session?.user) return null;

  const params = await searchParams;
  const checkoutResult = params?.checkout;
  const planParam = params?.plan?.trim() || "";
  const selectedPlan = isValidPlanId(planParam) ? getChatPlan(planParam) : null;
  const billing: BillingPeriod = params?.billing === "annual" ? "annual" : "monthly";

  const { env } = await getCloudflareContext({ async: true });
  const e = env as { CHAT_DB?: unknown };
  const db = getDb(e.CHAT_DB);
  const memberships = await db
    .select({
      orgId: organizationMembers.organizationId,
      orgName: organizations.name,
      role: organizationMembers.role,
    })
    .from(organizationMembers)
    .innerJoin(
      organizations,
      eq(organizationMembers.organizationId, organizations.id),
    )
    .where(eq(organizationMembers.userId, session.user.id));
  const firstOrg = memberships[0];
  const bots = firstOrg
    ? await db
        .select()
        .from(chatbots)
        .where(eq(chatbots.organizationId, firstOrg.orgId))
    : [];
  const bot = bots[0];

  const cfg = getBillingConfig(env as never);
  const entitlement = firstOrg ? await getEntitlement(db, firstOrg.orgId) : null;
  const allowance = firstOrg ? await checkMessageAllowance(db, cfg, firstOrg.orgId) : null;
  const plan = entitlement ? getChatPlan(entitlement.planId) : null;
  const [sub] = firstOrg
    ? await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.organizationId, firstOrg.orgId))
        .limit(1)
    : [];
  const trialEndsAt =
    entitlement?.status === "trialing" && sub?.currentPeriodEnd
      ? sub.currentPeriodEnd
      : null;
  const trialDaysLeft = trialEndsAt
    ? // eslint-disable-next-line react-hooks/purity -- server component: computed once per request.
      Math.max(0, Math.ceil((trialEndsAt.getTime() - Date.now()) / 86_400_000))
    : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as {session.user.email}
        </p>
      </div>

      {checkoutResult === "success" && (
        <p className="rounded-lg border border-border p-4 text-sm" role="status">
          Subscription started — your {TRIAL_DAYS}-day free trial is active.
          Publish your assistant to go live; nothing is charged until the
          trial ends.
        </p>
      )}
      {checkoutResult === "cancelled" && (
        <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground" role="status">
          Checkout cancelled — nothing was charged. Pick a plan below whenever
          you are ready.
        </p>
      )}

      {bot ? (
        <section className="rounded-lg border border-border p-4" aria-label="Assistant status">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{bot.name}</p>
            <StatusDot status={bot.status} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {bot.status === "published" ? (
              <>
                Live at{" "}
                <Link href={`/c/${bot.publicId}`} className="underline underline-offset-4">
                  /c/{bot.publicId}
                </Link>
              </>
            ) : (
              "Draft — publish from the Assistant workspace to go live."
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href="/assistant"
              className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
            >
              Open assistant
            </Link>
            <Link
              href="/knowledge"
              className="inline-flex h-9 items-center rounded-md border border-input bg-background px-3 text-sm font-medium"
            >
              Manage knowledge
            </Link>
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          No assistant yet. Contact support if this persists after signup.
        </p>
      )}

      <section className="rounded-lg border border-border p-4" aria-label="Plan and usage">
        <p className="text-sm font-medium">Plan and usage</p>
        {plan && allowance && entitlement ? (
          <div className="mt-1 flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {plan.name} · {allowance.used.toLocaleString()} of{" "}
              {allowance.limit.toLocaleString()} AI replies used this month.
              {!allowance.allowed && <> Limit reached — upgrade to keep answering.</>}
            </p>
            {entitlement.status === "trialing" && trialEndsAt && (
              <p className="text-sm" role="status">
                Trial ends {trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })}
                {trialDaysLeft !== null && <> ({trialDaysLeft} day{trialDaysLeft === 1 ? "" : "s"} left)</>} —
                cancel anytime before then and pay nothing.
              </p>
            )}
            {bot && <PortalButton chatbotId={bot.id} />}
          </div>
        ) : bot ? (
          <div className="mt-1 flex flex-col gap-3">
            {selectedPlan ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {selectedPlan.name} · {billing === "annual" ? "annual billing" : "monthly billing"} ·
                  free for {TRIAL_DAYS} days, then the plan rate. Card
                  required at checkout.
                </p>
                <CheckoutButton
                  chatbotId={bot.id}
                  planId={selectedPlan.id}
                  billing={billing}
                  label={`Start ${TRIAL_DAYS}-day free trial`}
                />
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  No active subscription — visitors see an upgrade message
                  until a plan is active. Publishing requires a subscription.
                </p>
                <Link
                  href="/plans"
                  className="inline-flex h-9 w-fit items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
                >
                  Choose a plan
                </Link>
              </>
            )}
          </div>
        ) : allowance?.allowed ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Early access — reply limits are not enforced yet.
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            No active subscription — visitors see an upgrade message until a
            plan is active.
          </p>
        )}
      </section>

      {memberships.length > 0 && (
        <section className="rounded-lg border border-border p-4" aria-label="Workspace">
          <p className="text-sm font-medium">{firstOrg?.orgName}</p>
          <p className="mt-1 text-xs text-muted-foreground">Role: {firstOrg?.role}</p>
        </section>
      )}
    </div>
  );
}

/** Monochrome status indicator — no color semantics, label carries meaning. */
function StatusDot({ status }: { status: string }) {
  const live = status === "published";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        aria-hidden="true"
        className={`inline-block h-2 w-2 rounded-full ${live ? "bg-foreground" : "border border-muted-foreground"}`}
      />
      {live ? "Published" : "Draft"}
    </span>
  );
}

export const dynamic = "force-dynamic";
