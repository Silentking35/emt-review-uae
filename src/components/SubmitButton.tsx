"use client";
import { useFormStatus } from "react-dom";

// A form's submit button that shows it is working: it disables itself (no double submits)
// and shows a small spinner with "pendingText" until the server answers.
export default function SubmitButton({ children, pendingText, className = "btn", name, value, formAction, disabled }: {
  children: React.ReactNode; pendingText?: string; className?: string; name?: string; value?: string; formAction?: (fd: FormData) => void; disabled?: boolean;
}) {
  const { pending, data } = useFormStatus();
  // With several buttons in one form (Approve / Reject), only the one that was pressed shows the spinner.
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button className={className} name={name} value={value} formAction={formAction} disabled={pending || disabled} aria-busy={mine || undefined}>
      {mine && <Spinner />}
      {mine && pendingText ? pendingText : children}
    </button>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg className={`${className} motion-safe:animate-spin flex-none`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
