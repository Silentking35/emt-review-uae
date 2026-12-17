import Link from "next/link";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import { formatUaeTime } from "@/lib/trial";
import { openBillingPortal } from "../billing-actions";
import { deleteAccount, updateName } from "./actions";

export const metadata = { title: "Account" };

export default async function Account({ searchParams }: PageProps<"/account">) {
  const sp = await searchParams;
  const { profile, access, hasAccess, onTrial } = await getViewer();
  const end = access?.current_period_end ? new Date(access.current_period_end).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  return (
    <div className="wrap py-10 grid gap-6 lg:grid-cols-2">
      {typeof sp.error === "string" && <div className="lg:col-span-2"><Notice error={sp.error} /></div>}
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
        {onTrial && access?.current_period_end ? (
          <>
            <p className="mb-1"><b className="text-ok">Free trial</b></p>
            <p className="text-mute mb-4">Full access until {formatUaeTime(access.current_period_end)}. No card is on file and nothing is charged when it ends. <Link href="/pricing" className="text-blued underline">See plans</Link></p>
          </>
        ) : access && hasAccess ? (
          <>
            <p className="mb-1"><b className="text-ok">Active</b>{access.plan ? ` · ${access.plan}` : ""}{access.source === "manual" ? " · granted by admin" : ""}</p>
            {end && <p className="text-mute mb-4">{access.cancel_at_period_end ? "Ends" : "Renews"} on {end}</p>}
          </>
        ) : profile?.role !== "student" ? (
          <p className="mb-4">Staff accounts have full access.</p>
        ) : (
          <p className="mb-4">{access?.source === "trial" ? "Your free trial has ended. " : ""}No active subscription. <Link href="/pricing" className="text-blued underline">See plans</Link></p>
        )}
        {access?.source === "stripe" && (
          <form action={openBillingPortal}><button className="btn">Manage billing</button></form>
        )}
      </section>
      <section id="your-data" className="panel lg:col-span-2">
        <h2 className="text-2xl font-extrabold mb-2">Your data</h2>
        <p className="text-mute mb-4">Under the UAE data protection law you can get a copy of your data or delete your account. See our <Link className="text-blued underline" href="/privacy">privacy policy</Link>.</p>
        <form action="/account/export/pdf" method="post" className="grid gap-3 max-w-md mb-3">
          <h3 className="font-extrabold">Download my data as a secured PDF</h3>
          <p className="text-[15px] text-mute">Choose a password for the file. You&apos;ll need it to open the PDF. We don&apos;t keep it, so write it down: if you forget it, just download a new copy.</p>
          <label className="field">PDF password (8+ characters)<input className="input" type="password" name="pdf_password" minLength={8} maxLength={64} autoComplete="new-password" required /></label>
          <label className="field">Type the password again<input className="input" type="password" name="pdf_password_confirm" minLength={8} maxLength={64} autoComplete="new-password" required /></label>
          <button className="btn justify-self-start">Download secured PDF</button>
        </form>
        <p className="text-sm text-mute mb-6">Need it for another app? <a className="text-blued underline" href="/account/export" download>Download a machine-readable copy (JSON)</a>. It isn&apos;t password protected, so store it safely.</p>
        <details className="border border-line rounded-xl p-4">
          <summary className="font-semibold cursor-pointer">Delete my account</summary>
          <form action={deleteAccount} className="grid gap-3 mt-3 max-w-md">
            <p className="text-[15px]">This permanently deletes your account, progress and quiz history. It can&apos;t be undone.{access?.source === "stripe" && hasAccess ? " Cancel your paid plan under Manage billing first." : ""}</p>
            <label className="field">Type DELETE to confirm<input className="input" name="confirm" autoComplete="off" required /></label>
            <button className="btn-danger justify-self-start">Delete my account</button>
          </form>
        </details>
      </section>
    </div>
  );
}
