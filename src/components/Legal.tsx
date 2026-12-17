export const COMPANY = process.env.NEXT_PUBLIC_COMPANY_NAME || "EMT Review UAE";
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@example.com";
export const UPDATED = "17 December 2026";

export default function Legal({ title, sections }: { title: string; sections: [string, React.ReactNode][] }) {
  return (
    <article className="wrap py-10 max-w-3xl">
      <h1 className="text-4xl font-extrabold mb-2">{title}</h1>
      <p className="text-mute mb-8">Last updated {UPDATED}</p>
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
