import "server-only";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { COMPANY, CONTACT } from "@/components/Legal";
import { TOPICS } from "@/lib/constants";
import type { MyData } from "@/lib/my-data";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
const LOGO = readFileSync(path.join(process.cwd(), "src/assets/logo.png"));
const fonts = {
  regular: readFileSync(path.join(FONT_DIR, "NotoSans-Regular.ttf")),
  bold: readFileSync(path.join(FONT_DIR, "NotoSans-Bold.ttf")),
  arRegular: readFileSync(path.join(FONT_DIR, "NotoSansArabic-Regular.ttf")),
  arBold: readFileSync(path.join(FONT_DIR, "NotoSansArabic-Bold.ttf")),
};
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const BLUE = "#0b3d91";
const MUTE = "#5b6170";

const when = (iso: string | null | undefined, withTime = false) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }) + (withTime ? " (UAE time)" : "")
    : "-";
const topicName = (t: string) => (TOPICS as Record<string, string>)[t] ?? (t === "all" ? "All topics" : t);

/**
 * Builds the "Download my data" report as a PDF encrypted with AES-256 (PDF 1.7 extension level 3).
 * It opens only with `password`, which the user chose and which we never store or log.
 * The owner password is random and thrown away, so the file's restrictions can't be lifted with a known key.
 */
export function buildDataPdf(data: MyData, password: string): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
    bufferPages: true, // so page numbers can be added at the end
    pdfVersion: "1.7ext3",
    userPassword: password,
    ownerPassword: randomBytes(32).toString("hex"),
    permissions: { printing: "highResolution", copying: false, modifying: false, annotating: false, fillingForms: false, contentAccessibility: true, documentAssembly: false },
    info: { Title: `Your personal data - ${COMPANY}`, Author: COMPANY, Subject: "Personal data report under UAE Federal Decree-Law No. 45 of 2021 (PDPL)" },
  });
  doc.registerFont("r", fonts.regular);
  doc.registerFont("b", fonts.bold);
  doc.registerFont("ar", fonts.arRegular);
  doc.registerFont("arb", fonts.arBold);

  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const W = doc.page.width - 100;
  // Pick the Arabic font for any text containing Arabic, so names and notes in Arabic render shaped and right to left.
  const text = (s: string, o: { bold?: boolean; size?: number; color?: string; x?: number; y?: number; width?: number; continued?: boolean; align?: "left" | "right" } = {}) => {
    const ar = ARABIC.test(s);
    doc.font(ar ? (o.bold ? "arb" : "ar") : o.bold ? "b" : "r").fontSize(o.size ?? 10.5).fillColor(o.color ?? "#16171a");
    const opts = { width: o.width ?? W, continued: o.continued, align: o.align, ...(ar ? { features: ["rtla" as const] } : {}) };
    if (o.x !== undefined) doc.text(s, o.x, o.y ?? doc.y, opts);
    else doc.text(s, opts);
  };
  const ensure = (h: number) => { if (doc.y + h > doc.page.height - 60) doc.addPage(); };
  const heading = (s: string) => { doc.moveDown(0.8); ensure(40); text(s, { bold: true, size: 14, color: BLUE }); doc.moveDown(0.3); };
  const row = (label: string, value: string) => {
    ensure(18);
    const y = doc.y;
    text(label, { x: 50, y, width: 150, color: MUTE });
    const yAfterLabel = doc.y;
    text(value || "-", { x: 205, y, width: W - 155 });
    doc.y = Math.max(doc.y, yAfterLabel);
    doc.x = 50;
  };

  // Header band
  doc.rect(0, 0, doc.page.width, 84).fill(BLUE);
  doc.rect(0, 84, doc.page.width, 6).fill("#ffd23f");
  doc.image(LOGO, 50, 12, { width: 60, height: 60 });
  text(COMPANY, { x: 124, y: 14, bold: true, size: 14, color: "#ffffff", width: W - 74 });
  text("Your personal data report", { x: 124, y: 60, size: 11, color: "#ffffff" });
  doc.x = 50;
  doc.y = 110;
  text(`Prepared on ${when(data.exported_at, true)} at your request, under the UAE Personal Data Protection Law (Federal Decree-Law No. 45 of 2021). This file is protected with the password you chose. Keep it safe: it contains personal information.`, { color: MUTE, size: 10 });

  heading("Account");
  row("Name", data.profile?.full_name || "-");
  row("Email", data.profile?.email || data.account.email || "-");
  row("Account type", data.profile?.role === "admin" ? "Super admin" : data.profile?.role ? data.profile.role[0].toUpperCase() + data.profile.role.slice(1) : "-");
  row("Joined", when(data.profile?.created_at));
  row("Account ID", data.account.id);

  heading("Subscription and access");
  const s = data.subscription;
  if (!s) row("Status", "No subscription or trial on record");
  else {
    row("Status", s.status);
    row("Type", s.source === "trial" ? "Free trial" : s.source === "manual" ? "Granted by admin" : "Card subscription (Stripe)");
    row("Plan", s.plan || "-");
    row(s.cancel_at_period_end ? "Ends" : "Access until", when(s.current_period_end, true));
    row("Last changed", when(s.updated_at, true));
  }

  heading(`Quiz history (${data.quiz_attempts.length})`);
  if (!data.quiz_attempts.length) text("No quizzes taken yet.", { color: MUTE });
  else {
    const cols = [50, 165, 220, 375, 445];
    const head = ["Date", "Exam", "Topic", "Mode", "Score"];
    ensure(20);
    let y = doc.y;
    head.forEach((h, i) => text(h, { x: cols[i], y, bold: true, size: 9.5, color: MUTE, width: 140 }));
    doc.moveTo(50, doc.y + 2).lineTo(50 + W, doc.y + 2).strokeColor("#d9dce3").lineWidth(0.5).stroke();
    doc.y += 5;
    for (const a of data.quiz_attempts) {
      ensure(16);
      y = doc.y;
      const pct = a.total ? Math.round((a.score / a.total) * 100) : 0;
      [when(a.created_at), a.exam, topicName(a.topic), a.mode === "exam" ? "Mock exam" : "Practice", `${a.score}/${a.total} (${pct}%)`]
        .forEach((v, i) => text(v, { x: cols[i], y, size: 9.5, width: i === 2 ? 150 : 110 }));
      doc.y = y + 15;
    }
    doc.x = 50;
    doc.moveDown(0.3);
    text("The per-question answers behind each score are in the machine-readable (JSON) copy.", { size: 9, color: MUTE });
  }

  if (data.instructor_request) {
    heading("Instructor application");
    row("Status", data.instructor_request.status);
    row("Applied", when(data.instructor_request.created_at));
    row("What you told us", data.instructor_request.credentials);
  }
  if (data.questions_written.length) {
    heading(`Questions you wrote (${data.questions_written.length})`);
    data.questions_written.forEach((q, i) => { ensure(30); text(`${i + 1}. ${q.question}`); text(`${topicName(q.topic)} · ${q.status} · ${when(q.created_at)}`, { size: 9, color: MUTE }); doc.moveDown(0.3); });
  }
  if (data.videos_added.length) {
    heading(`Videos you added (${data.videos_added.length})`);
    data.videos_added.forEach((v, i) => { ensure(30); text(`${i + 1}. ${v.title}`); text(`${topicName(v.topic)} · ${v.status} · ${when(v.created_at)}`, { size: 9, color: MUTE }); doc.moveDown(0.3); });
  }

  heading(`Activity log (${data.activity_log.length}${data.activity_log.length >= 1000 ? ", latest" : ""})`);
  if (!data.activity_log.length) text("No activity recorded yet.", { color: MUTE });
  else {
    text("Records of your sign-ins, assessments and account requests, newest first. They are kept for 12 months for security and academic integrity, then deleted.", { size: 9, color: MUTE });
    doc.moveDown(0.3);
    for (const a of data.activity_log.slice(0, 300)) {
      ensure(16);
      const y = doc.y;
      text(when(a.created_at, true), { x: 50, y, size: 9.5, width: 140, color: MUTE });
      text([a.action.charAt(0).toUpperCase() + a.action.slice(1), a.detail].filter(Boolean).join(" · "), { x: 195, y, size: 9.5, width: W - 145 });
      doc.y = Math.max(doc.y, y + 15);
    }
    doc.x = 50;
    if (data.activity_log.length > 300) text("Older records are in the machine-readable (JSON) copy.", { size: 9, color: MUTE });
  }

  heading("What we don't hold");
  text("Card numbers and bank details go directly to our payment provider, Stripe, and never reach us. Your password is stored only as a one-way hash, so we can't see it. If you used the free trial, we keep a one-way code made from your email (not the email itself) for 2 years so the trial stays one per person.");

  heading("Your rights");
  text(`You can correct your name on your Account page, download this report again, or delete your account there. For anything else, including billing records, email ${CONTACT}. We answer within 30 days. You may also complain to the UAE Data Office.`);
  doc.moveDown(0.6);
  text("يمكنك تصحيح اسمك أو تنزيل هذا التقرير مرة أخرى أو حذف حسابك من صفحة الحساب. لأي طلب آخر راسلنا عبر البريد الإلكتروني، ونرد خلال ثلاثين يوماً.", { size: 10, align: "right" });
  // Numbers are written as words above: pdfkit has no bidi algorithm, so digits inside Arabic text come out reversed.

  // Page numbers
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // stop the footer line from spilling onto a new page
    doc.font("r").fontSize(8.5).fillColor(MUTE).text(`${COMPANY} · Personal data report · Page ${i + 1} of ${range.count}`, 50, doc.page.height - 40, { width: W, align: "center", lineBreak: false });
  }
  doc.end();
  return done;
}
