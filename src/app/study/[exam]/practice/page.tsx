import { notFound } from "next/navigation";
import { TOPIC_KEYS, type TopicKey } from "@/lib/constants";
import { examFromSlug } from "@/lib/exams";
import { getExamQuestions, getQuestionVideos } from "../../data";
import Quiz from "../../Quiz";

export const metadata = { title: "Practice" };

export default async function Practice({ params, searchParams }: PageProps<"/study/[exam]/practice">) {
  const [{ exam: slug }, sp] = await Promise.all([params, searchParams]);
  const exam = examFromSlug(slug);
  if (!exam) notFound();
  const [questions, videos] = await Promise.all([getExamQuestions(exam), getQuestionVideos()]);
  const topic = TOPIC_KEYS.includes(sp.topic as TopicKey) ? (sp.topic as TopicKey) : "all";
  const count = [10, 20, 50, 0].includes(Number(sp.count)) ? Number(sp.count) : 10;
  return (
    <div className="wrap py-6 sm:py-8">
      <Quiz key={`${topic}-${count}-${sp.start}`} exam={exam} kind="practice" questions={questions} videos={videos} initialTopic={topic} initialCount={count} autoStart={sp.start === "1"} />
      <p className="text-sm text-mute mt-3 max-w-3xl mx-auto">Original practice questions, not real exam items. Follow your own service&apos;s protocols where they differ.</p>
    </div>
  );
}
