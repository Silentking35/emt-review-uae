"use client";
import { useActionState, useState } from "react";
import SubmitButton from "@/components/SubmitButton";
import { addInstructor, resendInvite, type AddInstructorState } from "../instructor-actions";

function Result({ state }: { state: AddInstructorState }) {
  const [copied, setCopied] = useState(false);
  if (!state || (!state.ok && !state.error)) return null;
  return (
    <div role="status" className={`rounded-lg px-4 py-3 text-[15px] ${state.error ? "bg-badbg text-bad" : "bg-okbg text-ok"}`}>
      <p>{state.error || state.ok}</p>
      {state.link && (
        <div className="flex flex-wrap gap-2 mt-2">
          <input className="input !w-auto flex-1 text-sm" readOnly value={state.link} aria-label="One-time invitation link" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="btn-ghost !px-3" onClick={() => navigator.clipboard.writeText(state.link!).then(() => setCopied(true))}>{copied ? "Copied" : "Copy link"}</button>
        </div>
      )}
    </div>
  );
}

// "Add an instructor" panel on /admin/instructors.
export default function AddInstructor() {
  const [state, action] = useActionState(addInstructor, null);
  return (
    <form action={action} className="panel grid gap-3 mb-8" key={state?.ok ? state.ok : "form"}>
      <div>
        <h2 className="text-2xl mb-1">Add an instructor</h2>
        <p className="text-mute text-[15px]">Type their email. If they already have an account they become an instructor straight away. If not, they get an invitation email to choose a password, and their instructor workspace is ready when they sign in.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field">Email<input className="input" name="email" type="email" required maxLength={254} autoComplete="off" defaultValue={state?.error ? state.email : ""} /></label>
        <label className="field">Full name (optional)<input className="input" name="full_name" maxLength={120} autoComplete="off" /></label>
      </div>
      <label className="field">Note for the record (optional)<input className="input" name="note" maxLength={500} placeholder="For example: paramedic, DOH licensed, teaches cardiology" /></label>
      <Result state={state} />
      <div><SubmitButton className="btn" pendingText="Adding">Add instructor</SubmitButton></div>
    </form>
  );
}

// "Resend invitation" for an instructor who has not joined yet.
export function ResendInvite({ id }: { id: string }) {
  const [state, action] = useActionState(resendInvite, null);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <div><SubmitButton className="btn-ghost !px-3" pendingText="Sending">Resend invitation</SubmitButton></div>
      <Result state={state} />
    </form>
  );
}
