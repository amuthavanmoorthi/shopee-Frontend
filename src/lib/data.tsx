import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "./auth";
import { makeMockData } from "@/mocks/data";
import type { Entities, Table } from "./types";
import { taiwanDate } from "./utils";
import { canCancelBooking, shiftStart } from "./shift-rules";
import { validateRecord } from "./validation";
import type { AttendanceReport } from "./attendance-reconciliation";

// All data lives in an in-memory mock store. It resets on reload or sign-out.
const AttendanceMockContext = createContext({
  reports: [] as AttendanceReport[],
  saveReport: (_report: AttendanceReport) => {},
});
export const useMockAttendanceReports = () => useContext(AttendanceMockContext);
const MockContext = createContext({
  data: makeMockData(),
  setData: (_table: Table, _rows: unknown[]) => {},
});
export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(makeMockData);
  const [reports, setReports] = useState<AttendanceReport[]>([]);
  const { profile } = useAuth();
  const client = useQueryClient();
  useEffect(() => {
    setData(makeMockData());
    setReports([]);
  }, [profile?.id]);
  useEffect(() => {
    void client.invalidateQueries({ queryKey: [profile?.id] });
  }, [data, client, profile?.id]);
  return (
    <MockContext.Provider
      value={{
        data,
        setData: (table, rows) =>
          setData((prev) => ({ ...prev, [table]: rows })),
      }}
    >
      <AttendanceMockContext.Provider
        value={{
          reports,
          saveReport: (report) => setReports((prev) => [...prev, report]),
        }}
      >
        {children}
      </AttendanceMockContext.Provider>
    </MockContext.Provider>
  );
}
export interface ListOptions {
  page?: number;
  size?: number;
  search?: string;
  searchColumn?: string;
  order?: string;
  ascending?: boolean;
  eq?: Record<string, string>;
  gte?: Record<string, string>;
  enabled?: boolean;
  ids?: string[];
}
export function useRows<K extends Table>(table: K, options: ListOptions = {}) {
  const { profile } = useAuth();
  const store = useContext(MockContext);
  const {
    page = 0,
    size = 100,
    search = "",
    searchColumn,
    order,
    ascending = true,
    eq = {},
    gte = {},
    enabled = true,
    ids,
  } = options;
  return useQuery({
    queryKey: [
      profile?.id,
      table,
      { page, size, search, searchColumn, order, ascending, eq, gte, ids },
    ],
    enabled: !!profile && enabled && (!ids || ids.length > 0),
    queryFn: async (): Promise<{ rows: Entities[K][]; count: number }> => {
      let rows = store.data[table] as Entities[K][];
      rows = rows.filter((row) => {
        const obj = row as unknown as Record<string, unknown>;
        return (
          (!ids || ids.includes(String(obj.id))) &&
          Object.entries(eq).every(([k, v]) => String(obj[k]) === v) &&
          Object.entries(gte).every(([k, v]) => String(obj[k]) >= v) &&
          (!search ||
            String(obj[searchColumn ?? "title"] ?? "")
              .toLowerCase()
              .includes(search.toLowerCase()))
        );
      });
      if (order)
        rows = [...rows].sort(
          (a, b) =>
            String(
              (a as unknown as Record<string, unknown>)[order],
            ).localeCompare(
              String((b as unknown as Record<string, unknown>)[order]),
            ) * (ascending ? 1 : -1),
        );
      return {
        rows: rows.slice(page * size, (page + 1) * size),
        count: rows.length,
      };
    },
  });
}
export function useSave<K extends Table>(table: K) {
  const { profile } = useAuth();
  const store = useContext(MockContext);
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      values,
      id,
      remove = false,
    }: {
      values?: Record<string, unknown>;
      id?: string;
      remove?: boolean;
    }) => {
      if (values) values = validateRecord(table, values);
      const rows = store.data[table] as unknown as Record<string, unknown>[];
      store.setData(
        table,
        remove
          ? rows.filter((row) => row.id !== id)
          : id
            ? rows.map((row) => (row.id === id ? { ...row, ...values } : row))
            : [
                {
                  ...values,
                  id: crypto.randomUUID(),
                  created_at: new Date().toISOString(),
                },
                ...rows,
              ],
      );
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: [profile?.id, table] });
      void client.invalidateQueries({
        queryKey: [profile?.id, "workforce_directory"],
      });
      void client.invalidateQueries({ queryKey: [profile?.id, "snapshot"] });
      toast.success("Changes saved");
    },
    onError: (e) => toast.error(e.message),
  });
}
export function useBooking() {
  const { profile } = useAuth();
  const store = useContext(MockContext);
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      shiftId,
      cancel,
      workerId,
    }: {
      shiftId: string;
      cancel: boolean;
      workerId?: string;
    }) => {
      const shift = store.data.shifts.find((s) => s.id === shiftId);
      if (!shift) throw new Error("Shift not found");
      const uid = workerId ?? profile!.id;
      const booking = store.data.bookings.find(
        (b) => b.shift_id === shiftId && b.worker_id === uid,
      );
      if (cancel && booking?.status !== "Confirmed") return;
      if (
        cancel &&
        (shift.status === "Completed" ||
          shiftStart(shift) <= Date.now() ||
          (profile?.role !== "admin" && !canCancelBooking(shift)))
      )
        throw new Error("Cancellation is closed for this shift");
      if (!cancel && booking?.status === "Confirmed") return;
      if (
        !cancel &&
        shift.slots_total !== null &&
        shift.reserved_count >= shift.slots_total
      )
        throw new Error("Shift is full");
      store.setData("bookings", [
        ...store.data.bookings.filter((b) => b.id !== booking?.id),
        {
          id: booking?.id ?? crypto.randomUUID(),
          shift_id: shiftId,
          worker_id: uid,
          status: cancel ? "Cancelled" : "Confirmed",
          created_at: new Date().toISOString(),
          cancelled_at: cancel ? new Date().toISOString() : null,
        },
      ]);
      store.setData(
        "shifts",
        store.data.shifts.map((s) =>
          s.id === shiftId
            ? { ...s, reserved_count: s.reserved_count + (cancel ? -1 : 1) }
            : s,
        ),
      );
    },
    onSuccess: (_data, args) => {
      for (const table of [
        "bookings",
        "shifts",
        "workers",
        "snapshot",
        "registration_analytics",
        "registration_responses",
        "workforce_directory",
        "attendance-performance",
      ])
        void client.invalidateQueries({ queryKey: [profile?.id, table] });
      toast.success(
        args.cancel
          ? "Booking cancelled"
          : "You’re booked. See you at your shift!",
      );
    },
    onError: (e) => toast.error(e.message),
  });
}
export function useWorker() {
  const { profile } = useAuth();
  const query = useRows("workers", { eq: { id: profile?.id ?? "" } });
  return { ...query, worker: query.data?.rows[0] };
}
export function useSnapshot() {
  const { profile } = useAuth();
  const store = useContext(MockContext);
  return useQuery({
    queryKey: [profile?.id, "snapshot"],
    enabled: !!profile,
    queryFn: async () => {
      const w = store.data.workers[0];
      return {
        worked: w.total_shifts_worked,
        cancellations: w.total_cancellations,
        streak: w.verified_streak,
        upcoming: store.data.bookings.filter(
          (b) =>
            b.status === "Confirmed" &&
            store.data.shifts.some(
              (s) => s.id === b.shift_id && s.shift_date >= taiwanDate(),
            ),
        ).length,
      };
    },
  });
}
