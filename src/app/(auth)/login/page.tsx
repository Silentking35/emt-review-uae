import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import Notice from "@/components/Notice";
import { signIn } from "../actions";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return (
    <AuthCard title="Sign in to your account">
      <Notice error={s("error")} message={s("message")} />
      <form action={signIn} className="grid gap-4">
        <input type="hidden" name="next" value={s("next") || "/study"} />
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn">Sign in</button>
      </form>
      <p className="mt-5 text-[15px] flex flex-wrap justify-between gap-2">
        <Link className="text-blued underline" href="/forgot">Forgot password?</Link>
        <span>New here? <Link className="text-blued underline" href="/signup">Create an account</Link></span>
      </p>
    </AuthCard>
  );
}
