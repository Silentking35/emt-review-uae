export default function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="wrap py-10 sm:py-16">
      <div className="panel max-w-md mx-auto">
        <h1 className="text-3xl font-extrabold leading-tight mb-5">{title}</h1>
        {children}
      </div>
    </div>
  );
}
