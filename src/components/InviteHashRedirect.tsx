"use client";
import { useEffect } from "react";

// Safety net: if Supabase sends an invitation link to the site's home page instead of /auth/welcome
// (it does that when /auth/welcome is missing from the allowed redirect URLs), forward it there.
export default function InviteHashRedirect() {
  useEffect(() => {
    const { hash, pathname } = window.location;
    if (pathname !== "/auth/welcome" && /[#&]type=invite\b/.test(hash) && hash.includes("access_token=")) {
      window.location.replace(`/auth/welcome${hash}`);
    }
  }, []);
  return null;
}
