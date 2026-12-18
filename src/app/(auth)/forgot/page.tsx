import AuthCard from "@/components/AuthCard";
import { forgotPassword } from "../actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Reset password" };

export default function Forgot() {
  return (
    <AuthCard title="Reset your password">
      <form action={forgotPassword} className="grid gap-4">
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <SubmitButton className="btn" pendingText="Sending">Send reset link</SubmitButton>
      </form>
    </AuthCard>
  );
}
