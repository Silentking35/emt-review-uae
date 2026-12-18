import Link from "next/link";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import { PLANS, TRIAL_DAYS } from "@/lib/constants";
import { formatUaeTime } from "@/lib/trial";
import { startCheckout } from "../billing-actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Pricing", description: "Plans for DOH, DCAS and MOH EMT exam practice. Every new account gets a 3-day free trial, no card needed.", alternates: { canonical: "/pricing" } };

export default async function Pricing({ searchParams }: PageProps<"/pricing">) {
  const sp = await searchParams;
  const { user, access, hasAccess, onTrial } = await getViewer();
  const locked = hasAccess && !onTrial; // students on the free trial can subscribe at any time
  // Until Stripe is connected (no Price ids set), say so instead of letting people hit an error at checkout.
  const paymentsOpen = PLANS.every((p) => !!process.env[p.env]) && !!process.env.STRIPE_SECRET_KEY;
  return (
    <div className="wrap py-10 sm:py-14">
      <p className="eyebrow">Enrolment</p>
      <h1 className="text-4xl sm:text-5xl leading-tight mb-3">Enrolment options</h1>
      <p className="text-mute max-w-2xl mb-8">Every option includes all three examination tracks, the full question bank, mock examinations and performance reports. You may cancel at any time from your account.</p>
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      {!user && <Notice message={`New here? Every new account gets ${TRIAL_DAYS} days of full access free. No card needed, and nothing is charged when the trial ends.`} />}
      {onTrial && access?.current_period_end && <Notice message={`You're on the free trial until ${formatUaeTime(access.current_period_end)}. Subscribing now ends the trial and starts your paid plan straight away.`} />}
      {locked && <Notice message="You already have access." />}
      {user && !locked && !paymentsOpen && <Notice message="Online payment opens soon. Until then your free trial gives you full access, or contact us to arrange access." />}
      <div className="grid gap-4 sm:grid-cols-3">
        {PLANS.map((p, i) => (
          <div key={p.key} className={`panel flex flex-col gap-3 ${i === 1 ? "!border-blue border-2" : ""}`}>
            <h2 className="text-xl">{p.name}</h2>
            <p><span className="serif text-4xl font-semibold text-blued">{p.price}</span> <span className="text-mute">{p.per}</span></p>
            <div className="mt-auto">
              {user ? (
                <form action={startCheckout}>
                  <input type="hidden" name="plan" value={p.key} />
                  <SubmitButton className="btn w-full" disabled={locked || !paymentsOpen}>{paymentsOpen ? "Subscribe" : "Opens soon"}</SubmitButton>
                </form>
              ) : (
                <Link href="/signup" className="btn w-full">Start free trial</Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-mute mt-6">Prices are in UAE dirhams (AED). Payments are processed securely by Stripe. See our <Link className="underline" href="/terms">terms</Link> and <Link className="underline" href="/refunds">refund policy</Link>. The free trial is once per person.</p>
    </div>
  );
}
