import Link from "next/link";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { EXAMS, EXAM_KEYS } from "@/lib/constants";
import { examFromSlug, examSlug } from "@/lib/exams";
import { Locked } from "../Locked";
import ExamTabs, { RememberExam } from "./ExamTabs";

export function generateStaticParams() {
  return EXAM_KEYS.map((k) => ({ exam: examSlug(k) }));
}

// One exam at a time: the other two are hidden until the student taps "Change exam".
export default async function ExamLayout({ children, params }: LayoutProps<"/study/[exam]">) {
  const exam = examFromSlug((await params).exam);
  if (!exam) notFound();
  const { hasAccess } = await getViewer();
  if (!hasAccess) return <Locked />;
  const slug = examSlug(exam);
  return (
    <>
      <RememberExam slug={slug} />
      <div className="chrome bg-card border-b border-line">
        <div className="wrap py-3 flex items-center gap-3">
          <span className="flex-none grid place-items-center size-11 rounded-xl bg-blue text-white text-sm font-extrabold">{exam}</span>
          <span className="flex-1 leading-tight">
            <b className="block font-extrabold">{EXAMS[exam].title}</b>
            <span className="hidden sm:block text-sm text-mute">{EXAMS[exam].authority}</span>
          </span>
          <Link href="/study" className="btn-ghost !min-h-10 !px-3 text-sm">Change<span className="hidden sm:inline">&nbsp;exam</span></Link>
        </div>
        <ExamTabs slug={slug} />
      </div>
      {/* Bottom padding keeps content clear of the phone tab bar. */}
      <div className="pb-24 sm:pb-0">{children}</div>
    </>
  );
}
