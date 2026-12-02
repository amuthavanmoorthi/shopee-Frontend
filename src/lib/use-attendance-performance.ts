import { useEffect, useState } from "react";
import { useAuth } from "./auth";
import { useRows, useMockAttendanceReports } from "./data";
import { attendancePerformance } from "./attendance-performance";
import { taiwanDate } from "./utils";
export function useAttendancePerformance(selectedMonth?: string) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const month = selectedMonth ?? taiwanDate().slice(0, 7);
  const { profile } = useAuth();
  const { reports } = useMockAttendanceReports();
  const bookings = useRows("bookings", { size: 1000 });
  const shifts = useRows("shifts", { size: 1000 });
  const workers = useRows("workers", { size: 1000 });
  const rows = attendancePerformance(
    workers.data?.rows || [],
    bookings.data?.rows || [],
    shifts.data?.rows || [],
    reports,
    month,
    now,
  );
  return {
    data:
      profile?.role === "admin"
        ? rows
        : rows.filter((row) => row.worker_id === profile?.id),
    isPending: workers.isPending || bookings.isPending || shifts.isPending,
    error: workers.error || bookings.error || shifts.error,
    refetch: async () => {},
  };
}
