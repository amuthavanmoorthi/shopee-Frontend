import type { Shift, Worker } from "./types";
export function remainingPlaces(
  s: Pick<Shift, "slots_total" | "reserved_count">,
) {
  return s.slots_total === null
    ? null
    : Math.max(0, s.slots_total - s.reserved_count);
}
export function shiftStart(s: Pick<Shift, "shift_date" | "start_time">) {
  return Date.parse(`${s.shift_date}T${s.start_time.slice(0, 5)}:00+08:00`);
}
export function durationHours(s: Pick<Shift, "start_time" | "end_time">) {
  const minutes = (time: string) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const n = minutes(s.end_time) - minutes(s.start_time);
  return (n <= 0 ? n + 1440 : n) / 60;
}
export function bonusAmount(value: string | undefined): number | null {
  if (!value) return 0;
  const text = value
    .trim()
    .replace(/^(NT\$|NTD|\$)\s*/i, "")
    .replace(/,/g, "");
  return /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : null;
}
export function isBookable(s: Shift, now = Date.now()) {
  return (
    s.publication_status !== "draft" &&
    s.status === "Open" &&
    (s.slots_total === null || s.reserved_count < s.slots_total) &&
    shiftStart(s) > now &&
    (!s.booking_deadline || Date.parse(s.booking_deadline) > now)
  );
}
export function eligibilityReason(worker?: Worker) {
  if (!worker) return "Complete your worker profile first.";
  if (!worker.arc_number || !worker.full_name || !worker.email)
    return "Complete your identity details before booking.";
  if (!["Compliant", "Expiring_Soon"].includes(worker.compliance_status))
    return "Administrator document approval is required.";
  if (
    !worker.arc_document ||
    !worker.work_permit_document ||
    !worker.arc_expiry_date ||
    !worker.work_permit_expiry_date
  )
    return "Upload both documents and their expiry dates.";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (worker.arc_expiry_date < today || worker.work_permit_expiry_date < today)
    return "Renew your expired documents before booking.";
  return "";
}
export function hotJobs(shifts: Shift[], now = Date.now()) {
  return shifts
    .filter(
      (s) =>
        isBookable(s, now) &&
        durationHours(s) >= 12 &&
        bonusAmount(s.bonuses["12"]) !== null,
    )
    .map((s) => ({
      shift: s,
      bonus: bonusAmount(s.bonuses["12"])!,
      potential: s.hourly_rate * 12 + bonusAmount(s.bonuses["12"])!,
    }))
    .sort(
      (a, b) =>
        b.potential - a.potential ||
        b.shift.hourly_rate - a.shift.hourly_rate ||
        shiftStart(a.shift) - shiftStart(b.shift) ||
        a.shift.id.localeCompare(b.shift.id),
    )
    .slice(0, 3);
}

export function canCancelBooking(s: Pick<Shift, "shift_date" | "start_time" | "status" | "booking_deadline">, now = Date.now()) {
  return s.status !== "Completed" && shiftStart(s) > now &&
    (!s.booking_deadline || Date.parse(s.booking_deadline) > now);
}
