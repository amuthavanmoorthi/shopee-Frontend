import { useRows } from "./data";

/** Scheduling and reconciliation read the same mock shift records. */
export function useScheduleRows() {
  const shifts = useRows("shifts", { size: 1000 });
  return { ...shifts, data: shifts.data?.rows };
}
