export const EXAMS = {
  DOH: { name: "DOH", sub: "Abu Dhabi licensing", title: "DOH Abu Dhabi licensing", authority: "Department of Health, Abu Dhabi", about: "Department of Health Abu Dhabi. For EMT titles: a Pearson VUE computer-based exam of 100 to 150 multiple-choice questions in 150 minutes, then an OSCE. Results are pass or fail.", bp: { air: 18, car: 20, tra: 20, med: 22, obp: 10, ops: 10 } },
  DCAS: { name: "DCAS", sub: "Dubai Ambulance", title: "DCAS Dubai Ambulance", authority: "Dubai Corporation for Ambulance Services", about: "Dubai Corporation for Ambulance Services. EMTs and paramedics sit a Prometric knowledge exam, then a DCAS practical test. Question count, time and pass mark are not published.", bp: { air: 16, car: 18, tra: 24, med: 18, obp: 8, ops: 16 } },
  MOH: { name: "MOH", sub: "Ministry of Health", title: "MOH (MOHAP) licensing", authority: "Ministry of Health and Prevention", about: "Ministry of Health and Prevention. Depending on your title: a Prometric computer-based exam, a written exam or an oral exam. Question count, time and pass mark are not published.", bp: { air: 18, car: 20, tra: 18, med: 20, obp: 10, ops: 14 } },
} as const;
export type ExamKey = keyof typeof EXAMS;
export const EXAM_KEYS = Object.keys(EXAMS) as ExamKey[];

export const TOPICS = {
  air: "Airway & breathing",
  car: "Cardiac & resuscitation",
  tra: "Trauma",
  med: "Medical emergencies",
  obp: "Obstetrics & paediatrics",
  ops: "Operations & ethics",
} as const;
export type TopicKey = keyof typeof TOPICS;
export const TOPIC_KEYS = Object.keys(TOPICS) as TopicKey[];

// Free trial for new students. Must match the interval in supabase/migrations/0005_free_trial.sql.
export const TRIAL_DAYS = 3;

// Prices are placeholders until the owner sets them. Each plan maps to a Stripe Price id in env.
export const PLANS = [
  { key: "monthly", name: "Monthly", price: "AED 99", per: "per month", env: "STRIPE_PRICE_MONTHLY" },
  { key: "quarterly", name: "3 months", price: "AED 249", per: "every 3 months", env: "STRIPE_PRICE_QUARTERLY" },
  { key: "yearly", name: "12 months", price: "AED 799", per: "per year", env: "STRIPE_PRICE_YEARLY" },
] as const;
export type PlanKey = (typeof PLANS)[number]["key"];

export type Question = {
  id: string;
  topic: TopicKey;
  exams: ExamKey[];
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  status: "draft" | "pending" | "published" | "rejected";
  review_note: string | null;
  author_id: string | null;
};
