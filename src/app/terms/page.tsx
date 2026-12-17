/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Link from "next/link";
import Legal, { COMPANY, CONTACT } from "@/components/Legal";
import { TRIAL_DAYS } from "@/lib/constants";

export const metadata = { title: "Terms of service", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <Legal title="Terms of service" arabic={{
      title: "ملخص شروط الخدمة",
      points: [
        `تجربة مجانية لمدة ${TRIAL_DAYS} أيام لكل طالب جديد، تبدأ عند تأكيد البريد الإلكتروني، وتمنح نفس صلاحيات الاشتراك المدفوع.`,
        "لا نطلب بيانات البطاقة لبدء التجربة، ولا يتم خصم أي مبلغ ولا يبدأ أي اشتراك تلقائياً عند انتهائها.",
        "التجربة المجانية مرة واحدة لكل شخص. إنشاء حسابات إضافية للحصول على تجارب أخرى غير مسموح.",
        "عند الاشتراك أثناء التجربة تنتهي التجربة ويبدأ الاشتراك المدفوع من يوم الدفع.",
        "الاشتراكات المدفوعة تتجدد تلقائياً حتى تلغيها من صفحة حسابك، ويستمر وصولك حتى نهاية الفترة المدفوعة.",
        "الأسعار بالدرهم الإماراتي وتشمل ضريبة القيمة المضافة حيثما تنطبق.",
        "نحن غير تابعين لدائرة الصحة أبوظبي أو مؤسسة دبي لخدمات الإسعاف أو وزارة الصحة ووقاية المجتمع، ولا نضمن النجاح في أي امتحان.",
        "هذه الشروط لا تحد من حقوقك بموجب القانون الاتحادي رقم 15 لسنة 2020 بشأن حماية المستهلك.",
        `للاستفسارات: ${CONTACT}`,
      ],
    }} sections={[
      ["Who we are", <p key="a">{COMPANY} (&quot;we&quot;) runs this exam preparation website. By creating an account or subscribing you agree to these terms. If you do not agree, do not use the service. An Arabic summary of the key terms is shown at the top of this page.</p>],
      ["What the service is", <>
        <p>We provide original practice questions, explanations, mock exams and progress tracking to help you prepare for emergency medical technician exams set by UAE health authorities.</p>
        <p><b>We are not affiliated with, endorsed by or connected to the Department of Health Abu Dhabi, the Dubai Corporation for Ambulance Services, the Ministry of Health and Prevention, Pearson VUE or Prometric.</b> Our questions are written by us and are not real exam questions. We do not guarantee that you will pass any exam.</p>
        <p>The content is for study only. It is not medical advice and does not replace your training, your service&apos;s clinical protocols or the directions of your medical director.</p>
      </>],
      ["Your account", <>
        <p>You must give accurate details, be at least 18 years old (or have a parent or guardian&apos;s consent), and keep your password secret. One account is for one person. Sharing your login or letting others use your subscription is not allowed and may lead to suspension.</p>
      </>],
      ["Free trial", <>
        <p>Every new student account gets a free trial of {TRIAL_DAYS} days ({TRIAL_DAYS * 24} hours) with the same access as a paid plan. The trial starts when you confirm your email address, and your account page shows the exact date and time it ends, in UAE time.</p>
        <p>The trial is free. We do not ask for card details to start it, and <b>nothing is charged and no plan starts automatically when it ends</b>. When the trial ends your access to the question bank stops until you choose a paid plan. Your account and progress are kept.</p>
        <p>The free trial is offered once per person. Opening more accounts, including with variations of the same email address, to get further trials is not allowed. If we end a trial because we reasonably believe it breaks this rule, we will tell you by email and explain why, and you can reply to dispute it.</p>
        <p>If you subscribe during the trial, the trial ends and your paid plan starts on the day you pay.</p>
        <p>We may change or withdraw the free trial offer for future sign-ups. This does not affect a trial that has already started.</p>
      </>],
      ["Subscriptions and payment", <>
        <p>Paid plans renew automatically at the end of each billing period at the price shown when you subscribed, until you cancel. Prices are in UAE dirhams and include VAT where it applies. Payments are processed by Stripe; we do not store your card details.</p>
        <p>You can cancel any time from your account page. Cancelling stops future renewals; you keep access until the end of the period you have paid for. Refunds are covered by our <Link className="underline" href="/refunds">refund policy</Link>.</p>
        <p>We will give at least 30 days&apos; notice by email before changing the price of an existing plan, and the new price applies from your next renewal.</p>
      </>],
      ["Acceptable use", <p>You may not copy, scrape, resell, publish or share our questions or explanations, try to get around access controls, or interfere with the service. We may suspend or close accounts that break these terms, and will refund any unused prepaid period unless the breach involved fraud or copying our content.</p>],
      ["Intellectual property", <p>All questions, explanations and site content belong to us or our instructors and are licensed to you for personal, non-commercial study while your subscription is active. Instructors who submit questions grant us a non-exclusive, perpetual licence to publish and edit them on the service.</p>],
      ["Liability", <p>We work hard to keep content accurate but cannot promise it is free of errors or always up to date with exam changes. To the extent the law allows, our total liability to you is limited to the fees you paid in the 12 months before the claim. Nothing in these terms limits rights you have under UAE consumer protection law that cannot be excluded.</p>],
      ["Changes and ending the service", <p>We may update these terms. We will tell you about important changes by email or on the site before they apply. If we stop offering the service, we will refund the unused part of any prepaid subscription.</p>],
      ["Governing law", <p>These terms are governed by the laws of the United Arab Emirates as applied in the Emirate of [emirate of your trade licence]. Disputes go to the competent courts of that emirate, without affecting your right to complain to consumer protection authorities.</p>],
      ["Contact", <p>Questions about these terms: {CONTACT}</p>],
    ]} />
  );
}
