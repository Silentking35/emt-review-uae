import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import Notice from "@/components/Notice";
import { signUp } from "../actions";

export const metadata = { title: "Sign up" };

export default async function Signup({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  return (
    <AuthCard title="Create your account">
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      <form action={signUp} className="grid gap-4">
        <label className="field">Full name<input className="input" name="full_name" autoComplete="name" required maxLength={120} /></label>
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password (8+ characters)<input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        <label className="flex gap-3 items-start text-[15px]">
          <input type="checkbox" name="agree" required className="mt-1 size-5 accent-red" />
          <span>I agree to the <Link className="text-blued underline" href="/terms">terms</Link> and <Link className="text-blued underline" href="/privacy">privacy policy</Link>.</span>
        </label>
        <button className="btn">Create account</button>
      </form>
      <p className="mt-5 text-[15px]">Already have an account? <Link className="text-blued underline" href="/login">Log in</Link></p>
    </AuthCard>
  );
}
