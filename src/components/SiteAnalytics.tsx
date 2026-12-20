"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Vercel Web Analytics: counts visitors and page views without cookies or stored identifiers.
// Before anything is sent we drop the query string and the #hash, so sign-in codes, invite
// tokens and search text in the address bar never leave the browser. Only the page path is kept.
function stripPrivateParts(event: BeforeSendEvent): BeforeSendEvent {
  try {
    const url = new URL(event.url);
    url.search = "";
    url.hash = "";
    return { ...event, url: url.toString() };
  } catch {
    return event;
  }
}

export default function SiteAnalytics() {
  return <Analytics beforeSend={stripPrivateParts} />;
}
