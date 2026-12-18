import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { fingerprint } from "@/lib/bulk-questions";
import BulkUpload from "./BulkUpload";

export const metadata = { title: "Bulk upload questions" };

export default async function BulkUploadPage() {
  const { user, profile, supabase } = await getViewer();
  if (!user) redirect("/login?next=/instructor/upload");
  if (profile?.role !== "instructor" && profile?.role !== "admin") redirect("/instructor");
  // Used by the preview to flag questions that are already in the bank. The server checks again on save.
  const { data } = await supabase.from("questions").select("question").neq("status", "rejected").limit(20000);
  const existing = [...new Set((data ?? []).map((q) => fingerprint(q.question)))];
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold mb-1">Bulk upload questions</h1>
      <p className="text-mute mb-6 max-w-3xl">
        Add many questions at once from an Excel or CSV file. Each question is tagged with its exams (DOH, DCAS, MOH) and topic.
        You see every row checked before anything is saved.
        {profile.role === "admin" ? " As admin you can publish them straight away." : " An admin reviews them before students see them."}
      </p>
      <BulkUpload isAdmin={profile.role === "admin"} existing={existing} />
    </div>
  );
}
