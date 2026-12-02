import {
  reconcileAttendance,
  type AttendanceReport,
} from "./attendance-reconciliation";
import type { Booking, Shift, Worker } from "./types";
export type AttendancePerformance = {
  worker_id: string;
  full_name: string;
  chinese_name: string;
  arc_number: string | null;
  applied: number;
  confirmed: number;
  attended: number;
  worked: number;
};
export function shiftEnd(shift: Shift) {
  const end = Date.parse(
    `${shift.shift_date}T${shift.end_time.slice(0, 5)}:00+08:00`,
  );
  return end + (shift.end_time <= shift.start_time ? 86400000 : 0);
}
export function attendancePerformance(
  workers: Worker[],
  bookings: Booking[],
  shifts: Shift[],
  reports: AttendanceReport[],
  month: string,
  now = Date.now(),
): AttendancePerformance[] {
  const byShift = new Map(shifts.map((s) => [s.id, s]));
  const byWorker = new Map(workers.map((w) => [w.id, w]));
  const active = bookings.filter(
    (b) =>
      b.status !== "Cancelled" &&
      byShift.get(b.shift_id)?.publication_status !== "draft" &&
      byShift.has(b.shift_id),
  );
  const verified = new Map<string, boolean>();
  // Replaying revisions in chronological order lets a correction replace earlier evidence.
  for (const report of [...reports].sort(
    (a, b) =>
      a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
  )) {
    const scope = active.filter((b) => {
      const s = byShift.get(b.shift_id)!;
      return (
        s.shift_date === report.work_date &&
        (!report.warehouse_key ||
          (s.warehouse_id || s.warehouse_name) === report.warehouse_key) &&
        (!report.shift_id || s.id === report.shift_id)
      );
    });
    const result = reconcileAttendance(
      scope.map((b) => ({
        bookingId: b.id,
        workerId: b.worker_id,
        name: byWorker.get(b.worker_id)?.full_name || "",
        arc: byWorker.get(b.worker_id)?.arc_number || "",
        warehouse: "",
        shift: "",
        bookingStatus: b.status,
      })),
      report.entries,
    );
    for (const row of result.registered)
      verified.set(row.bookingId, row.comparison === "Attended");
  }
  return workers
    .map((w) => {
      const own = active.filter((b) => b.worker_id === w.id);
      const elapsed = own.filter(
        (b) => shiftEnd(byShift.get(b.shift_id)!) <= now,
      );
      const monthly = elapsed
        .filter((b) => byShift.get(b.shift_id)!.shift_date.startsWith(month))
        .sort((a, b) => {
          const sa = byShift.get(a.shift_id)!,
            sb = byShift.get(b.shift_id)!;
          return (
            `${sb.shift_date}T${sb.start_time}`.localeCompare(
              `${sa.shift_date}T${sa.start_time}`,
            ) || b.id.localeCompare(a.id)
          );
        });
      return {
        worker_id: w.id,
        full_name: w.full_name,
        chinese_name: w.chinese_name,
        arc_number: w.arc_number,
        applied: own.filter((b) =>
          byShift.get(b.shift_id)!.shift_date.startsWith(month),
        ).length,
        confirmed: own.filter((b) =>
          byShift.get(b.shift_id)!.shift_date.startsWith(month),
        ).length,
        attended: monthly.filter((b) => verified.get(b.id)).length,
        worked: elapsed.filter((b) => verified.get(b.id)).length,
      };
    })
    .sort(
      (a, b) =>
        b.attended - a.attended ||
        b.applied - a.applied ||
        a.full_name.localeCompare(b.full_name) ||
        a.worker_id.localeCompare(b.worker_id),
    );
}
