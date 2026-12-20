/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Legal, { COMPANY, CONTACT } from "@/components/Legal";

export const metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <Legal title="Privacy policy" arabic={{
      title: "ملخص سياسة الخصوصية",
      points: [
        "نجمع اسمك وبريدك الإلكتروني ونتائج اختباراتك وحالة اشتراكك فقط لتقديم الخدمة. بيانات البطاقة تذهب مباشرة إلى Stripe ولا تصل إلينا.",
        "نستخدم Vercel Web Analytics لعدّ الزيارات ومشاهدات الصفحات بشكل مجمّع. لا يستخدم ملفات تعريف الارتباط (الكوكيز) ولا يخزن عنوان IP، ونحذف من الرابط أي رموز أو نصوص بحث قبل الإرسال. لا يمكن استخدامه لمعرفة هويتك.",
        "للتجربة المجانية نحتفظ برمز مشفّر أحادي الاتجاه مشتق من بريدك الإلكتروني (وليس البريد نفسه) لمنع تكرار التجربة، ونحذفه بعد سنتين.",
        "نحتفظ بسجل نشاط (تسجيل الدخول والخروج، والاختبارات المكتملة ونتائجها، وتنزيل البيانات، وإجراءات الإدارة) لحماية الحسابات ونزاهة التقييم، دون كلمات المرور أو إجاباتك أو بيانات البطاقة، ونحذفه تلقائياً بعد اثني عشر شهراً.",
        "لا نبيع بياناتك. مزودو الخدمة لدينا: Supabase وStripe وVercel، وقد تُخزن بعض البيانات خارج الدولة بضمانات تعاقدية.",
        "يمكنك تنزيل نسخة من بياناتك وحذف حسابك بنفسك من صفحة الحساب، أو طلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر البريد الإلكتروني، ونرد خلال 30 يوماً.",
        "نلتزم بالمرسوم بقانون اتحادي رقم 45 لسنة 2021 بشأن حماية البيانات الشخصية.",
        `للتواصل: ${CONTACT}`,
      ],
    }} sections={[
      ["Who is responsible", <p key="a">{COMPANY} is the controller of the personal data described here. We follow the UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL). Contact us at {CONTACT}.</p>],
      ["What we collect", <ul className="list-disc pl-6 grid gap-1">
        <li><b>Account details:</b> your name, email address and password (stored only in hashed form).</li>
        <li><b>Study data:</b> the quizzes you take, your answers and scores.</li>
        <li><b>Billing data:</b> your subscription plan and status. Card details go directly to Stripe and never reach us.</li>
        <li><b>Free trial record:</b> a one-way code (a SHA-256 hash) made from your email address, so we can offer the free trial once per person.</li>
        <li><b>Activity log:</b> a dated record of security and account events, such as signing in or out, failed sign-in attempts, password changes, completed assessments (exam, topic and score), data downloads, account deletion, billing changes and, for staff, content and administrative actions. It does not contain passwords, your individual answers, card details or IP addresses. For failed sign-ins and password reset requests we store only a one-way code made from the email address entered, not the address itself.</li>
        <li><b>Technical data:</b> sign-in cookies needed to keep you logged in, and basic server logs.</li>
        <li><b>Visit statistics:</b> we use Vercel Web Analytics to count visitors and page views. It uses no cookies and stores nothing on your device. For each page view it records the page address (we remove anything after a &quot;?&quot; or &quot;#&quot; first, so sign-in codes and search text are never sent), the referring website, your approximate country, and your browser, operating system and device type. Visitors are told apart only by a code made from your IP address and browser that is discarded and changes every day, so it cannot be used to identify you or follow you across days or other websites. Your IP address is not stored.</li>
      </ul>],
      ["Why we use it", <ul className="list-disc pl-6 grid gap-1">
        <li>To provide the service you signed up for: your account, access, quizzes and progress (performance of our contract with you).</li>
        <li>To take payment and keep billing records (contract and legal obligations, including tax law).</li>
        <li>To show instructors which questions students find hardest. They only see combined statistics that cannot identify you.</li>
        <li>To keep accounts secure, detect misuse such as repeated failed sign-ins or shared accounts, keep assessment records trustworthy, and account for staff and administrative actions (activity log; performance of our contract with you, and our legal obligations, including PDPL security duties).</li>
        <li>To understand how many people visit and which pages are used, so we can improve the service (our legitimate interest in running and improving the platform; the statistics are combined and do not identify you).</li>
        <li>To send service emails such as sign-up confirmation, password resets and billing notices. We will only send marketing with your consent.</li>
      </ul>],
      ["Who we share it with", <>
        <p>We use these service providers, who process data on our behalf under contract: Supabase (database and sign-in), Stripe (payments) and Vercel (hosting and visit statistics). We do not sell your data.</p>
        <p>Some of these providers store data outside the UAE. Where that happens we rely on transfer safeguards permitted by the PDPL, such as contractual protections.</p>
      </>],
      ["How long we keep it", <p>We keep your account and study data while your account is open. If you delete your account we erase it within 30 days, except billing records we must keep for tax and accounting purposes (generally up to 5 years). We also keep the free trial record described above for 2 years after it is created, then delete it automatically. It does not contain your email address. Activity log records are kept for 12 months and then deleted automatically. Visit statistics are combined and kept by Vercel for the period their analytics plan allows, and contain no account details. If you delete your account, its records are unlinked from your name and email and are deleted when they reach 12 months. We keep it because the free trial is offered once per person under our terms, which you accept when you sign up (performance of our contract with you and the protection of our legal rights).</p>],
      ["Your rights", <p>You can ask to access, correct or delete your data, to restrict or object to its processing, or to receive a copy in a portable format. You can download a copy of your data (as a password-protected PDF, or as a machine-readable JSON file) and delete your account yourself on your Account page, or email {CONTACT}. We will answer within 30 days. You may also complain to the UAE Data Office.</p>],
      ["Security", <p>Data is encrypted in transit, access is limited by role, and each student can see only their own results. Every sign-in and important action is recorded in an activity log that nobody using the platform can edit or delete. You can see your own recent activity on your Account page, and only super admins can see the full log.</p>],
      ["Children", <p>The service is meant for adults training as EMTs. We do not knowingly collect data from children under 18 without a parent or guardian&apos;s consent.</p>],
      ["Changes", <p>We will post any changes here and email you about significant ones.</p>],
    ]} />
  );
}
