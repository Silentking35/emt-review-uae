/* eslint-disable react/jsx-key -- static section tuples; Legal renders them with keys */
import Legal, { COMPANY, CONTACT } from "@/components/Legal";

export const metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <Legal title="Privacy policy" sections={[
      ["Who is responsible", <p key="a">{COMPANY} is the controller of the personal data described here. We follow the UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL). Contact us at {CONTACT}.</p>],
      ["What we collect", <ul className="list-disc pl-6 grid gap-1">
        <li><b>Account details:</b> your name, email address and password (stored only in hashed form).</li>
        <li><b>Study data:</b> the quizzes you take, your answers and scores.</li>
        <li><b>Billing data:</b> your subscription plan and status. Card details go directly to Stripe and never reach us.</li>
        <li><b>Free trial record:</b> a one-way code (a SHA-256 hash) made from your email address, so we can offer the free trial once per person.</li>
        <li><b>Technical data:</b> sign-in cookies needed to keep you logged in, and basic server logs.</li>
      </ul>],
      ["Why we use it", <ul className="list-disc pl-6 grid gap-1">
        <li>To provide the service you signed up for: your account, access, quizzes and progress (performance of our contract with you).</li>
        <li>To take payment and keep billing records (contract and legal obligations, including tax law).</li>
        <li>To show instructors which questions students find hardest, using combined results that do not name you (our legitimate interest in improving content).</li>
        <li>To send service emails such as sign-up confirmation, password resets and billing notices. We will only send marketing with your consent.</li>
      </ul>],
      ["Who we share it with", <>
        <p>We use these service providers, who process data on our behalf under contract: Supabase (database and sign-in), Stripe (payments) and Vercel (hosting). We do not sell your data.</p>
        <p>Some of these providers store data outside the UAE. Where that happens we rely on transfer safeguards permitted by the PDPL, such as contractual protections.</p>
      </>],
      ["How long we keep it", <p>We keep your account and study data while your account is open. If you delete your account we erase it within 30 days, except billing records we must keep for tax and accounting purposes (generally up to 5 years). We also keep the free trial record described above, which does not contain your email address, so that the trial is not given twice (our legitimate interest in preventing abuse of a free offer).</p>],
      ["Your rights", <p>You can ask to access, correct or delete your data, to restrict or object to its processing, or to receive a copy in a portable format. Email {CONTACT}. We will answer within 30 days. You may also complain to the UAE Data Office.</p>],
      ["Security", <p>Data is encrypted in transit, access is limited by role, and each student can see only their own results.</p>],
      ["Children", <p>The service is meant for adults training as EMTs. We do not knowingly collect data from children under 18 without a parent or guardian&apos;s consent.</p>],
      ["Changes", <p>We will post any changes here and email you about significant ones.</p>],
    ]} />
  );
}
