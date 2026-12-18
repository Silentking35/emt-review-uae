import { EXAM_KEYS, TOPICS, TOPIC_KEYS, type Question } from "@/lib/constants";
import { saveQuestion } from "@/app/instructor/actions";
import SubmitButton from "@/components/SubmitButton";

export default function QuestionForm({ q, replaces, isAdmin, back }: { q?: Partial<Question>; replaces?: string; isAdmin: boolean; back: string }) {
  return (
    <form action={saveQuestion} className="grid gap-4">
      {q?.id && !replaces && <input type="hidden" name="id" value={q.id} />}
      {replaces && <input type="hidden" name="replaces" value={replaces} />}
      <input type="hidden" name="back" value={back} />
      <div className="flex flex-wrap gap-4">
        <label className="field">Topic
          <select className="input" name="topic" defaultValue={q?.topic ?? "air"}>
            {TOPIC_KEYS.map((k) => <option key={k} value={k}>{TOPICS[k]}</option>)}
          </select>
        </label>
        <fieldset className="field"><legend className="mb-1">Exams</legend>
          <div className="flex gap-4 min-h-11 items-center text-ink">
            {EXAM_KEYS.map((e) => (
              <label key={e} className="flex items-center gap-2"><input type="checkbox" name="exams" value={e} defaultChecked={q?.exams ? q.exams.includes(e) : true} className="size-5 accent-blue" />{e}</label>
            ))}
          </div>
        </fieldset>
      </div>
      <label className="field">Question<textarea className="input min-h-24" name="question" defaultValue={q?.question} required maxLength={1000} /></label>
      <fieldset className="grid gap-2"><legend className="text-sm text-mute mb-1">Options (select the correct one)</legend>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3 items-center">
            <input type="radio" name="answer" value={i} defaultChecked={(q?.answer ?? 0) === i} aria-label={`Option ${"ABCD"[i]} is correct`} className="size-5 accent-blue flex-none" />
            <input className="input" name={`opt${i}`} defaultValue={q?.options?.[i]} placeholder={`Option ${"ABCD"[i]}`} required maxLength={300} />
          </div>
        ))}
      </fieldset>
      <label className="field">Explanation<textarea className="input min-h-24" name="explanation" defaultValue={q?.explanation} required maxLength={2000} /></label>
      <div className="flex flex-wrap gap-3">
        {isAdmin && <SubmitButton className="btn" name="intent" value="publish" pendingText="Publishing">Publish</SubmitButton>}
        <SubmitButton className={isAdmin ? "btn-ghost" : "btn"} name="intent" value="submit" pendingText="Submitting">Submit for review</SubmitButton>
        <SubmitButton className="btn-ghost" name="intent" value="draft" pendingText="Saving">Save draft</SubmitButton>
      </div>
    </form>
  );
}
