import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import Notice from "@/components/Notice";
import { TRIAL_DAYS } from "@/lib/constants";
import { signUp } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import PasswordInput from "@/components/PasswordInput";

export const metadata = { title: "Sign up", description: "Create your account and start a 3-day free trial of UAE EMT exam practice.", alternates: { canonical: "/signup" } };

export default async function Signup({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  return (
    <AuthCard title="Create your account">
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      <p className="mb-4 text-[15px]"><b>{TRIAL_DAYS} days free.</b> Your trial starts when you confirm your email and gives full access to every question and mock exam. No card needed and nothing is charged when it ends. One free trial per person.</p>
      <p lang="ar" dir="rtl" className="mb-4 text-[15px]">تجربة مجانية لمدة {TRIAL_DAYS} أيام تبدأ عند تأكيد بريدك الإلكتروني. لا حاجة لبطاقة ولا يتم خصم أي مبلغ عند انتهائها. مرة واحدة لكل شخص.</p>
      <form action={signUp} className="grid gap-4">
        <label className="field">Full name<input className="input" name="full_name" autoComplete="name" required maxLength={120} /></label>
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password (8+ characters)<PasswordInput name="password" autoComplete="new-password" minLength={8} required /></label>
        <label className="flex gap-3 items-start text-[15px]">
          <input type="checkbox" name="agree" required className="mt-1 size-5 accent-blue" />
          <span>I agree to the <Link className="text-blued underline" href="/terms">terms</Link> (including the free trial terms) and <Link className="text-blued underline" href="/privacy">privacy policy</Link>.</span>
        </label>
        <SubmitButton className="btn" pendingText="Creating account">Create account</SubmitButton>
      </form>
      <p className="mt-5 text-[15px]">Already have an account? <Link className="text-blued underline" href="/login">Sign in</Link></p>
    </AuthCard>
  );
}
