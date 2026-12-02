import { useRows } from "./data";
import type { Shift } from "./types";
import type { RegistrationRow } from "./attendance-reconciliation";

export function useRegisteredShiftWorkers(shifts: Shift[], _scopeKey: string) {
  const previewBookings = useRows("bookings", { size: 1000 });
  const previewWorkers = useRows("workers", { size: 1000 });
  const shiftMap = new Map(shifts.map((s) => [s.id, s]));
  const rows: RegistrationRow[] = (previewBookings.data?.rows || [])
    .filter((b) => shiftMap.has(b.shift_id) && b.status !== "Cancelled")
    .map((b) => {
      const worker = previewWorkers.data?.rows.find(
          (w) => w.id === b.worker_id,
        ),
        shift = shiftMap.get(b.shift_id)!;
      return {
        bookingId: b.id,
        workerId: b.worker_id,
        name: worker?.full_name || "Unknown worker",
        arc: worker?.arc_number || "",
        warehouse: shift.warehouse_name,
        shift: `${shift.start_time.slice(0, 5)}–${shift.end_time.slice(0, 5)}`,
        bookingStatus: b.status,
      };
    });
  return {
    ...previewBookings,
    data: rows,
    isPending: previewBookings.isPending || previewWorkers.isPending,
    error: previewBookings.error || previewWorkers.error,
  };
}
