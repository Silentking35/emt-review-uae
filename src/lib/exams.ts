import { EXAM_KEYS, type ExamKey } from "@/lib/constants";

// Exams live at /study/doh, /study/dcas and /study/moh.
export const examSlug = (k: ExamKey) => k.toLowerCase();
export const examFromSlug = (s: string | undefined | null): ExamKey | null =>
  EXAM_KEYS.find((k) => k.toLowerCase() === String(s ?? "").toLowerCase()) ?? null;

// Remembers the last exam a student opened so the exam list can offer "Continue".
// A functional preference only: no personal data, one year.
export const LAST_EXAM_COOKIE = "last_exam";

// Mock exam timing: about one minute a question, like the DOH exam (up to 150 questions in 150 minutes).
export const MOCK_SIZES = [20, 50, 100] as const;
export const mockMinutes = (n: number) => n;
