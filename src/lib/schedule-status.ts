import type { Shift } from "./types";
export const FILLING_FAST_THRESHOLD = 0.8;
export function scheduleDateStatus(
  shifts: Pick<
    Shift,
    "publication_status" | "slots_total" | "reserved_count" | "status"
  >[],
) {
  const published = shifts.filter((s) => s.publication_status !== "draft");
  const active = published.filter((s) => s.status !== "Completed");
  if (
    active.length &&
    active.every(
      (s) => s.slots_total !== null && s.reserved_count >= s.slots_total || s.status === "Full",
    )
  )
    return { key: "full", label: "Full", className: "schedule-full" };
  if (
    active.some(
      (s) =>
        s.slots_total !== null && s.slots_total > 0 &&
        s.reserved_count / s.slots_total >= FILLING_FAST_THRESHOLD,
    )
  )
    return {
      key: "filling",
      label: "Filling fast",
      className: "schedule-filling",
    };
  if (published.length)
    return {
      key: "published",
      label: "Published",
      className: "schedule-published",
    };
  if (shifts.length)
    return { key: "draft", label: "Draft", className: "schedule-draft" };
  return { key: "empty", label: "", className: "bg-card" };
}
