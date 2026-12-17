export const COMPANY = process.env.NEXT_PUBLIC_COMPANY_NAME || "EMT Review UAE";
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@example.com";
export const UPDATED = "17 December 2026";

// UAE consumer protection rules expect key terms in Arabic. `arabic` renders an Arabic summary, right to left.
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
