import Link from "next/link";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import { PLANS } from "@/lib/constants";
import { startCheckout } from "../billing-actions";

export const metadata = { title: "Pricing" };

export default async function Pricing({ searchParams }: PageProps<"/pricing">) {
  const sp = await searchParams;
  const { user, hasAccess } = await getViewer();
  return (
    <div className="wrap py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl font-extrabold leading-none mb-3">Choose your plan</h1>
      <p className="text-mute max-w-2xl mb-8">Every plan unlocks all three exam tracks, every question, mock exams and progress tracking. Cancel any time from your account.</p>
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      {hasAccess && <Notice message="You already have access." />}
      <div className="grid gap-4 sm:grid-cols-3">
        {PLANS.map((p, i) => (
          <div key={p.key} className={`panel flex flex-col gap-3 ${i === 1 ? "border-red border-2" : ""}`}>
            <h2 className="text-xl font-extrabold">{p.name}</h2>
            <p><span className="text-4xl font-extrabold text-redd">{p.price}</span> <span className="text-mute">{p.per}</span></p>
            <div className="mt-auto">
              {user ? (
                <form action={startCheckout}>
                  <input type="hidden" name="plan" value={p.key} />
                  <button className="btn w-full" disabled={hasAccess}>Subscribe</button>
                </form>
              ) : (
                <Link href="/signup" className="btn w-full">Sign up to subscribe</Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-mute mt-6">Payments are processed securely by Stripe. See our <Link className="underline" href="/refunds">refund policy</Link>.</p>
    </div>
  );
}
