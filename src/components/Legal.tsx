export const COMPANY = process.env.NEXT_PUBLIC_COMPANY_NAME || "EMT Review UAE";
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@example.com";
export const UPDATED = "17 December 2026";

// Operator details for the legal pages. The business is based in the Philippines; students are UAE EMT candidates.
// Until the owner sets these in Vercel, the pages show bracketed placeholders so nothing false is published.
export const LEGAL_NAME = process.env.NEXT_PUBLIC_LEGAL_NAME || "[registered business name]";
export const ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "[registered business address, Philippines]";
export const REGISTRATION = process.env.NEXT_PUBLIC_BUSINESS_REGISTRATION || "[DTI or SEC registration number]";
export const TIN = process.env.NEXT_PUBLIC_BUSINESS_TIN || "[BIR TIN]";
export const DPO = process.env.NEXT_PUBLIC_DPO_EMAIL || CONTACT;
export const VENUE = process.env.NEXT_PUBLIC_LEGAL_VENUE || "[city of the registered address]";

// Most of our students are in the UAE, where consumer rules expect key terms in Arabic. `arabic` renders an Arabic summary, right to left.
export default function Legal({ title, sections, arabic }: { title: string; sections: [string, React.ReactNode][]; arabic?: { title: string; points: string[] } }) {
  return (
    <article className="wrap py-10 max-w-3xl">
      <h1 className="text-4xl font-extrabold mb-2">{title}</h1>
      <p className="text-mute mb-8">Last updated {UPDATED}</p>
      {arabic && (
        <section lang="ar" dir="rtl" className="panel mb-8 text-[17px] leading-loose">
          <h2 className="text-xl font-extrabold mb-2">{arabic.title}</h2>
          <ul className="list-disc pr-6 grid gap-1">{arabic.points.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="text-mute text-sm mt-3">هذا ملخص باللغة العربية للنقاط الرئيسية. النص الكامل أدناه.</p>
        </section>
      )}
      <div className="grid gap-7 text-[17px]">
        {sections.map(([h, body], i) => (
          <section key={h}>
            <h2 className="text-xl font-extrabold mb-2">{i + 1}. {h}</h2>
            <div className="grid gap-3">{body}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
