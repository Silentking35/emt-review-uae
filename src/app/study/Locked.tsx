import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { TRIAL_DAYS } from "@/lib/constants";
import { formatUaeTime } from "@/lib/trial";

// Shown instead of study pages when the student has no active plan or trial.
export async function Locked() {
  const { profile, access } = await getViewer();
  const trialOver = access?.source === "trial";
  return (
    <div className="wrap py-14">
      <div className="panel max-w-xl">
        <h1 className="text-3xl font-extrabold mb-3">{trialOver ? "Your free trial has ended" : "Unlock the question bank"}</h1>
        <p className="mb-5">Hi{profile?.full_name ? ` ${profile.full_name}` : ""}. {trialOver ? `Thanks for trying us for ${TRIAL_DAYS} days. Your progress is saved. ` : ""}Subscribe to get every DOH, DCAS and MOH practice question, mock exams and progress tracking.</p>
        <Link className="btn" href="/pricing">See plans</Link>
      </div>
    </div>
  );
}

export async function TrialBanner() {
  const { access, onTrial } = await getViewer();
  if (!onTrial || !access?.current_period_end) return null;
  return (
    <div className="panel !py-3 mb-5 flex flex-wrap gap-3 items-center justify-between">
      <p><b>Free trial</b> · full access until {formatUaeTime(access.current_period_end)}. Nothing is charged when it ends.</p>
      <Link className="btn-ghost !py-2" href="/pricing">See plans</Link>
    </div>
  );
}
