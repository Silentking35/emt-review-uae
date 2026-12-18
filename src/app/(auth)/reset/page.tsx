import AuthCard from "@/components/AuthCard";
import Notice from "@/components/Notice";
import { resetPassword } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import PasswordInput from "@/components/PasswordInput";

export const metadata = { title: "New password" };

export default async function Reset({ searchParams }: PageProps<"/reset">) {
  const sp = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      <form action={resetPassword} className="grid gap-4">
        <label className="field">New password<PasswordInput name="password" autoComplete="new-password" minLength={8} required /></label>
        <SubmitButton className="btn" pendingText="Saving">Save password</SubmitButton>
      </form>
    </AuthCard>
  );
}
