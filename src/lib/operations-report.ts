import type { Booking, Shift, Worker } from "./types";

export type Period = { from: string; to: string };
export type WarehouseSummary = {
  warehouse_name: string;
  shifts: number;
  registrations: number;
  capacity: number | null;
  undeclared_shifts: number;
  declared_capacity: number;
  declared_registrations: number;
};
export type Operations = {
  total_workers: number;
  new_employees: number;
  pending_reviews: number;
  registrations: number;
  registration_rate: number | null;
  capacity_utilization: number | null;
  undeclared_shifts: number;
  daily: { date: string; count: number }[];
  warehouses: WarehouseSummary[];
};
export function moveDate(date: string, days: number) {
  const value = new Date(date + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export function monthPeriod(month: string): Period {
  const first = month + "-01";
  const next = new Date(first + "T12:00:00Z");
  next.setUTCMonth(next.getUTCMonth() + 1);
  return { from: first, to: moveDate(next.toISOString().slice(0, 10), -1) };
}
export function precedingPeriod(period: Period, monthly: boolean): Period {
  if (monthly) return monthPeriod(moveDate(period.from, -1).slice(0, 7));
  const days =
    Math.round((Date.parse(period.to) - Date.parse(period.from)) / 86400000) +
    1;
  return { from: moveDate(period.from, -days), to: moveDate(period.from, -1) };
}
export function summarizeOperations(
  period: Period,
  shifts: Shift[],
  workers: Worker[],
  bookings: Booking[],
  now = Date.now(),
): Operations {
  const rows = shifts.filter(
    (s) =>
      s.publication_status !== "draft" &&
      s.shift_date >= period.from &&
      s.shift_date <= period.to,
  );
  const active = new Map<string, number>(),
    completed = new Map<string, number>();
  for (const booking of bookings) {
    if (booking.status === "Confirmed" || booking.status === "Completed")
      active.set(booking.shift_id, (active.get(booking.shift_id) ?? 0) + 1);
    if (booking.status === "Completed")
      completed.set(
        booking.shift_id,
        (completed.get(booking.shift_id) ?? 0) + 1,
      );
  }
  const grouped = new Map<string, WarehouseSummary>();
  let capacity = 0,
    registered = 0,
    completedCapacity = 0,
    completedBookings = 0;
  for (const shift of rows) {
    const count = active.get(shift.id) ?? 0;
    const row = grouped.get(shift.warehouse_name) ?? {
      warehouse_name: shift.warehouse_name,
      shifts: 0,
      registrations: 0,
      capacity: 0,
      undeclared_shifts: 0,
      declared_capacity: 0,
      declared_registrations: 0,
    };
    row.shifts++;
    row.registrations += count;
    if (shift.slots_total === null) {
      row.capacity = null;
      row.undeclared_shifts++;
    } else {
      if (row.capacity !== null) row.capacity += shift.slots_total;
      row.declared_capacity += shift.slots_total;
      row.declared_registrations += count;
      capacity += shift.slots_total;
      registered += count;
      if (shift.status === "Completed") {
        completedCapacity += shift.slots_total;
        completedBookings += completed.get(shift.id) ?? 0;
      }
    }
    grouped.set(shift.warehouse_name, row);
  }
  const end = Math.min(
    Date.parse(moveDate(period.to, 1) + "T00:00:00+08:00"),
    now,
  );
  const start = Date.parse(period.from + "T00:00:00+08:00");
  const eligible = workers.filter((w) => Date.parse(w.registered_at) < end);
  const daily: Operations["daily"] = [];
  for (let date = period.from; date <= period.to; date = moveDate(date, 1))
    daily.push({
      date,
      count: rows
        .filter((s) => s.shift_date === date)
        .reduce((n, s) => n + (active.get(s.id) ?? 0), 0),
    });
  return {
    total_workers: eligible.length,
    new_employees: eligible.filter((w) => Date.parse(w.registered_at) >= start)
      .length,
    pending_reviews: workers.filter(
      (w) => w.compliance_status === "Pending_Review",
    ).length,
    registrations: rows.reduce((n, s) => n + (active.get(s.id) ?? 0), 0),
    registration_rate: capacity ? (registered / capacity) * 100 : null,
    capacity_utilization: completedCapacity
      ? (completedBookings / completedCapacity) * 100
      : null,
    undeclared_shifts: rows.filter((s) => s.slots_total === null).length,
    daily,
    warehouses: [...grouped.values()].sort(
      (a, b) =>
        b.registrations - a.registrations ||
        a.warehouse_name.localeCompare(b.warehouse_name),
    ),
  };
}

export function yearPeriod(year: string): Period {
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}
export function monthlyRegistrations(
  daily: Operations["daily"],
  year: string,
): Operations["daily"] {
  const totals = new Map<string, number>();
  for (const day of daily) {
    const month = day.date.slice(0, 7);
    totals.set(month, (totals.get(month) || 0) + day.count);
  }
  return Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    return { date: `${month}-01`, count: totals.get(month) || 0 };
  });
}
