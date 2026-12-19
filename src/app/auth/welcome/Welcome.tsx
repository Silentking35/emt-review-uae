"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import PasswordInput from "@/components/PasswordInput";
import SubmitButton from "@/components/SubmitButton";
import Notice from "@/components/Notice";
import { createClient } from "@/lib/supabase/client";
import { setWelcomePassword } from "./actions";

// Invitation links from Supabase arrive with the session in the URL hash (#access_token=...), which the
// server never sees. Store that session in cookies here, remove it from the address bar, then ask for a password.
export default function Welcome() {
  const [phase, setPhase] = useState<"checking" | "ready" | "invalid">("checking");
  const [problem, setProblem] = useState<string>();
  const [state, action] = useActionState(setWelcomePassword, null);

  useEffect(() => {
    const url = new URL(window.location.href);
    // Custom email templates may send token_hash or code links instead: verify those on the server.
    const tokenHash = url.searchParams.get("token_hash");
    const code = url.searchParams.get("code");
    if (tokenHash || code) {
      const p = new URLSearchParams({ next: "/auth/welcome" });
      if (tokenHash) { p.set("token_hash", tokenHash); p.set("type", url.searchParams.get("type") || "invite"); }
      if (code) p.set("code", code);
      window.location.replace(`/auth/confirm?${p}`);
      return;
    }
    const hash = new URLSearchParams(url.hash.slice(1));
    const supabase = createClient();
    (async () => {
      const err = hash.get("error_description");
      const access = hash.get("access_token");
      const refresh = hash.get("refresh_token");
      if (err) { setProblem(err); setPhase("invalid"); return; }
      if (access && refresh) {
        const { error } = await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
        window.history.replaceState(null, "", "/auth/welcome");
        if (error) { setProblem(error.message); setPhase("invalid"); return; }
        setPhase("ready");
        return;
      }
      const { data } = await supabase.auth.getSession();
      setPhase(data.session ? "ready" : "invalid");
    })();
  }, []);

  if (phase === "checking") return <p className="text-mute" role="status">Opening your invitation…</p>;
  if (phase === "invalid") return (
    <div className="grid gap-3">
      <Notice error={`This invitation link does not work any more${problem ? ` (${problem})` : ""}. Links work once and expire after 24 hours.`} />
      <p className="text-[15px]">Ask the super admin to resend your invitation. If you already chose a password, <Link href="/login?next=/instructor" className="text-blued underline">sign in</Link>.</p>
    </div>
  );
  return (
    <form action={action} className="grid gap-4">
      <p className="text-[15px] text-mute">You have been added as an instructor. Choose a password to finish setting up your account.</p>
      <Notice error={state?.error} />
      <label className="field">Password<PasswordInput name="password" autoComplete="new-password" minLength={8} required /></label>
      <SubmitButton className="btn" pendingText="Saving">Save and open my workspace</SubmitButton>
    </form>
  );
}
