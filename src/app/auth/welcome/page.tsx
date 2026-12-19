import AuthCard from "@/components/AuthCard";
import Welcome from "./Welcome";

export const metadata = { title: "Welcome", robots: { index: false } };

export default function WelcomePage() {
  return (
    <AuthCard title="Welcome to the instructor team">
      <Welcome />
    </AuthCard>
  );
}
