// Shows when a trial or plan ends, always in UAE time so the wording matches the terms.
export function formatUaeTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dubai", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
  }) + " (UAE time)";
}
