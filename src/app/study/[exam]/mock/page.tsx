import { notFound } from "next/navigation";
import { examFromSlug } from "@/lib/exams";
import { getExamQuestions } from "../../data";
import Quiz from "../../Quiz";

export const metadata = { title: "Mock exam" };

export default async function Mock({ params }: PageProps<"/study/[exam]/mock">) {
  const exam = examFromSlug((await params).exam);
  if (!exam) notFound();
  const questions = await getExamQuestions(exam);
  return (
    <div className="wrap py-6 sm:py-8">
      <Quiz exam={exam} kind="mock" questions={questions} />
      <p className="text-sm text-mute mt-3 max-w-3xl mx-auto">Original practice questions, not real exam items. Timing and topic mix are estimates.</p>
    </div>
  );
}
