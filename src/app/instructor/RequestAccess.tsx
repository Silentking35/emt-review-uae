import Notice from "@/components/Notice";
import type { getViewer } from "@/lib/auth";
import { requestInstructorAccess } from "./video-actions";
import SubmitButton from "@/components/SubmitButton";

type Viewer = Awaited<ReturnType<typeof getViewer>>;

// Shown on /instructor to anyone who is not an approved instructor or super admin.
export default async function RequestAccess({ viewer, error, message }: { viewer: Viewer; error?: string; message?: string }) {
  const { data: req } = await viewer.supabase.from("instructor_requests").select("status, credentials, review_note, updated_at").eq("user_id", viewer.user!.id).maybeSingle();
  const status = req?.status as "pending" | "rejected" | "revoked" | "approved" | undefined;
  return (
    <div className="wrap py-10">
      <div className="panel max-w-2xl">
        <h1 className="text-3xl mb-2">Instructor workspace</h1>
        <p className="mb-4">Instructors write practice questions and upload explanatory videos for students. Access is by approval: a super admin checks every request.</p>
        <Notice error={error} message={message} />
        {status === "pending" ? (
          <p className="rounded-lg px-4 py-3 bg-warnbg mb-4"><b>Request pending.</b> Sent {new Date(req!.updated_at).toLocaleDateString("en-GB")}. You will see the workspace here once it is approved.</p>
        ) : status === "rejected" || status === "revoked" ? (
          <p className="rounded-lg px-4 py-3 bg-badbg text-bad mb-4"><b>{status === "rejected" ? "Your last request was not approved." : "Your instructor access was removed."}</b>{req?.review_note ? ` Note from the admin: ${req.review_note}` : ""} You can send a new request below.</p>
        ) : null}
        {status !== "pending" && (
          <form action={requestInstructorAccess} className="grid gap-3">
            <label className="field">Your qualifications and experience
              <textarea className="input min-h-28" name="credentials" required minLength={10} maxLength={1000} defaultValue={req?.credentials ?? ""}
                placeholder="For example: Paramedic, DCAS licence, 8 years on the road, CPR instructor." />
            </label>
            <SubmitButton className="btn justify-self-start" pendingText="Sending request">Request instructor access</SubmitButton>
          </form>
        )}
      </div>
    </div>
  );
}
