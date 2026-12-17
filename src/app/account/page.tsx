import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { openBillingPortal } from "../billing-actions";
import { updateName } from "./actions";

export const metadata = { title: "Account" };

export default async function Account() {
  const { profile, access, hasAccess } = await getViewer();
  const end = access?.current_period_end ? new Date(access.current_period_end).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  return (
    <div className="wrap py-10 grid gap-6 lg:grid-cols-2">
      <section className="panel">
        <h1 className="text-3xl font-extrabold mb-4">Your account</h1>
        <p className="text-mute mb-4">{profile?.email} · {profile?.role}</p>
        <form action={updateName} className="grid gap-3">
          <label className="field">Full name<input className="input" name="full_name" defaultValue={profile?.full_name} maxLength={120} /></label>
          <button className="btn-ghost justify-self-start">Save name</button>
        </form>
      </section>
      <section className="panel">
        <h2 className="text-2xl font-extrabold mb-3">Subscription</h2>
        {access && hasAccess ? (
          <>
            <p className="mb-1"><b className="text-ok">Active</b>{access.plan ? ` · ${access.plan}` : ""}{access.source === "manual" ? " · granted by admin" : ""}</p>
            {end && <p className="text-mute mb-4">{access.cancel_at_period_end ? "Ends" : "Renews"} on {end}</p>}
          </>
        ) : profile?.role !== "student" ? (
          <p className="mb-4">Staff accounts have full access.</p>
        ) : (
          <p className="mb-4">No active subscription. <Link href="/pricing" className="text-blued underline">See plans</Link></p>
        )}
        {access?.source === "stripe" && (
          <form action={openBillingPortal}><button className="btn">Manage billing</button></form>
        )}
      </section>
    </div>
  );
}
