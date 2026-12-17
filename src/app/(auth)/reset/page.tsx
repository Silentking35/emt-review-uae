import AuthCard from "@/components/AuthCard";
import Notice from "@/components/Notice";
import { resetPassword } from "../actions";

export const metadata = { title: "New password" };

export default async function Reset({ searchParams }: PageProps<"/reset">) {
  const sp = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
      <form action={resetPassword} className="grid gap-4">
        <label className="field">New password<input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        <button className="btn">Save password</button>
      </form>
    </AuthCard>
  );
}
