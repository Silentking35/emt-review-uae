import { getViewer } from "@/lib/auth";
import { InstructorTabs } from "./tabs";

// Tabs only for approved instructors and super admins; everyone else sees the request-access screen.
export default async function InstructorLayout({ children }: LayoutProps<"/instructor">) {
  const { profile } = await getViewer();
  const staff = profile?.role === "instructor" || profile?.role === "admin";
  return (
    <>
      {staff && <InstructorTabs />}
      {children}
    </>
  );
}
