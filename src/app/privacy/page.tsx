/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Legal, { ADDRESS, COMPANY, DPO, LEGAL_NAME, REGISTRATION } from "@/components/Legal";

export const metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <Legal title="Privacy policy" arabic={{
      title: "ملخص سياسة الخصوصية",
      points: [
        `المسؤول عن بياناتك هو ${LEGAL_NAME}، منشأة مسجلة في الفلبين. نلتزم بقانون خصوصية البيانات الفلبيني (القانون رقم 10173)، وبالمرسوم بقانون اتحادي رقم 45 لسنة 2021 بشأن حماية البيانات الشخصية لمستخدمينا في الإمارات.`,
        "نجمع اسمك وبريدك الإلكتروني ونتائج اختباراتك وحالة اشتراكك فقط لتقديم الخدمة. بيانات البطاقة تذهب مباشرة إلى مزود الدفع ولا تصل إلينا.",
        "للتجربة المجانية نحتفظ برمز مشفّر أحادي الاتجاه مشتق من بريدك الإلكتروني (وليس البريد نفسه) لمنع تكرار التجربة، ونحذفه بعد سنتين.",
        "لا نبيع بياناتك. تُخزن قاعدة البيانات في فرانكفورت بألمانيا (الاتحاد الأوروبي) لدى Supabase، ويستضيف الموقع Vercel، بضمانات تعاقدية.",
        "يمكنك تنزيل نسخة من بياناتك وحذف حسابك بنفسك من صفحة الحساب، أو طلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر البريد الإلكتروني، ونرد خلال 30 يوماً.",
        "يمكنك تقديم شكوى إلى اللجنة الوطنية للخصوصية في الفلبين، أو إلى مكتب البيانات في الإمارات إذا كنت مقيماً فيها.",
        `مسؤول حماية البيانات: ${DPO}`,
      ],
    }} sections={[
      ["Who is responsible", <>
        <p key="a">{LEGAL_NAME}, which runs {COMPANY}, is the personal information controller (data controller) for the personal data described here. We are registered in the Republic of the Philippines under {REGISTRATION}, at {ADDRESS}.</p>
        <p>We follow the Philippine Data Privacy Act of 2012 (Republic Act No. 10173), its implementing rules and the issuances of the National Privacy Commission (NPC). Because most of our students live in the UAE, we also follow the UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL) for their data.</p>
        <p>Our Data Protection Officer can be reached at {DPO}.</p>
      </>],
      ["What we collect", <ul className="list-disc pl-6 grid gap-1">
        <li><b>Account details:</b> your name, email address and password (stored only in hashed form).</li>
        <li><b>Study data:</b> the quizzes you take, your answers and scores.</li>
        <li><b>Billing data:</b> your subscription plan and status, and payment records such as the date and amount. Card details go directly to our payment provider and never reach us.</li>
        <li><b>Free trial record:</b> a one-way code (a SHA-256 hash) made from your email address, so we can offer the free trial once per person.</li>
        <li><b>Technical data:</b> sign-in cookies needed to keep you logged in, and basic server logs.</li>
      </ul>],
      ["Why we use it", <ul className="list-disc pl-6 grid gap-1">
        <li>To provide the service you signed up for: your account, access, quizzes and progress (performance of our contract with you).</li>
        <li>To take payment and keep billing records (contract, and legal obligations including Philippine tax law).</li>
        <li>To show instructors which questions students find hardest. They only see combined statistics that cannot identify you.</li>
        <li>To send service emails such as sign-up confirmation, password resets and billing notices. We will only send marketing with your consent.</li>
      </ul>],
      ["Who we share it with", <>
        <p>We use these service providers, who process data on our behalf under written contracts:</p>
        <ul className="list-disc pl-6 grid gap-1">
          <li><b>Supabase</b> (database, sign-in and sign-in emails). Our database is stored in Frankfurt, Germany, in the European Union.</li>
          <li><b>Vercel</b> (website hosting). Our pages run in Vercel&apos;s Frankfurt region. Vercel is a United States company.</li>
          <li><b>Our payment provider</b>, which handles card payments and, where it acts as reseller, the related tax. We will name it here before online payment opens.</li>
        </ul>
        <p>We do not sell your data. We may disclose data if the law requires it, for example to a court or tax authority.</p>
      </>],
      ["Transfers outside the Philippines and the UAE", <>
        <p>Your data is stored and processed outside the Philippines and outside the UAE, mainly in the European Union, and some providers may access it from the United States. We stay responsible for your data wherever it is processed, as the Philippine Data Privacy Act requires. We protect these transfers with contracts that bind each provider to protection at least equal to ours, including data processing agreements and standard contractual clauses.</p>
        <p>For UAE residents, we transfer data under the cross-border rules of the PDPL: to the European Union, whose data protection law (the GDPR) provides a high level of protection, and otherwise under contractual safeguards.</p>
      </>],
      ["How long we keep it", <p>We keep your account and study data while your account is open. If you delete your account we erase it within 30 days, except billing records we must keep for tax and accounting purposes (generally 5 years under Philippine tax rules, and longer if a tax audit or dispute is open). We also keep the free trial record described above for 2 years after it is created, then delete it automatically. It does not contain your email address. We keep it because the free trial is offered once per person under our terms, which you accept when you sign up (performance of our contract with you and the protection of our legal rights).</p>],
      ["Your rights", <>
        <p>You have the right to be informed about how we use your data, and to access, correct, delete or block it, to object to its processing, to receive a copy in a portable format, and to claim damages if your data is misused. UAE residents have equivalent rights under the PDPL.</p>
        <p>You can download a copy of your data (as a password-protected PDF, or as a machine-readable JSON file) and delete your account yourself on your Account page, or email {DPO}. We will answer within 30 days.</p>
        <p>You can complain to the National Privacy Commission of the Philippines (privacy.gov.ph). If you live in the UAE, you can also complain to the UAE Data Office.</p>
      </>],
      ["Security and breaches", <p>Data is encrypted in transit, access is limited by role, and each student can see only their own results. If a breach puts your data at real risk, we will notify the National Privacy Commission and you within 72 hours of becoming aware of it, as Philippine rules require, and notify the UAE Data Office where the PDPL requires.</p>],
      ["Children", <p>The service is meant for adults training as EMTs. We do not knowingly collect data from children under 18 without a parent or guardian&apos;s consent.</p>],
      ["Changes", <p>We will post any changes here and email you about significant ones.</p>],
    ]} />
  );
}
