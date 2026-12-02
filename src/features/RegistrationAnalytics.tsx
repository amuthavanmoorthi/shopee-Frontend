import { useState } from "react";
import { DataTable } from "@/components/DataTable";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/forms";
import { useRows } from "@/lib/data";
import { taiwanDate } from "@/lib/utils";
import { PageHeading } from "./WorkerPages";
type Analytics = {
  total: number;
  series: { period: string; count: number }[];
  warehouses: { warehouse: string; count: number }[];
};
type ResponseRow = {
  id: string;
  submitted_at: string;
  worker_id?: string;
  shift_id?: string;
  answers: Record<string, unknown>;
  worker: {
    full_name: string;
    arc_number: string | null;
    email: string;
  } | null;
  shift: {
    shift_date: string;
    warehouse_name: string;
    start_time: string;
    end_time: string;
  } | null;
};
function monthEnd() {
  const d = new Date(`${taiwanDate().slice(0, 7)}-01T12:00:00`);
  d.setMonth(d.getMonth() + 1, 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function RegistrationAnalyticsPage() {
  const [from, setFrom] = useState(`${taiwanDate().slice(0, 7)}-01`),
    [to, setTo] = useState(monthEnd()),
    [preset, setPreset] = useState("month"),
    [interval, setInterval] = useState<"day" | "week" | "month" | "year">(
      "day",
    );
  const valid =
    !!from &&
    !!to &&
    to >= from &&
    (Date.parse(to) - Date.parse(from)) / 86400000 <= 3660;
  function choose(value: string) {
    setPreset(value);
    const today = taiwanDate();
    if (value === "day") {
      setFrom(today);
      setTo(today);
      setInterval("day");
    }
    if (value === "month") {
      setFrom(`${today.slice(0, 7)}-01`);
      setTo(monthEnd());
      setInterval("day");
    }
    if (value === "year") {
      setFrom(`${today.slice(0, 4)}-01-01`);
      setTo(`${today.slice(0, 4)}-12-31`);
      setInterval("month");
    }
    if (value === "week") {
      const start = new Date(`${today}T12:00:00`);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const format = (d: Date) =>
        new Intl.DateTimeFormat("en-CA", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(d);
      setFrom(format(start));
      setTo(format(end));
      setInterval("day");
    }
  }
  const previewBookings = useRows("bookings", { size: 1000 }),
    previewShifts = useRows("shifts", { size: 1000 }),
    previewWorkers = useRows("workers", { size: 1000 });
  const previewRows: ResponseRow[] = (previewBookings.data?.rows ?? [])
    .filter((b) => b.status !== "Cancelled")
    .map((b) => ({
      id: b.id,
      answers: {},
      submitted_at: b.created_at,
      worker:
        previewWorkers.data?.rows.find((w) => w.id === b.worker_id) ?? null,
      shift: previewShifts.data?.rows.find((s) => s.id === b.shift_id) ?? null,
    }))
    .filter(
      (r) => r.shift && r.shift.shift_date >= from && r.shift.shift_date <= to,
    );
  const rows = previewRows;
  const previewSeries = new Map<string, number>(),
    previewWarehouses = new Map<string, number>();
  for (const row of previewRows) {
    const shift = row.shift!;
    let period = shift.shift_date;
    if (interval === "year") period = `${period.slice(0, 4)}-01-01`;
    if (interval === "month") period = `${period.slice(0, 7)}-01`;
    if (interval === "week") {
      const d = new Date(`${period}T12:00:00`);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      period = new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);
    }
    previewSeries.set(period, (previewSeries.get(period) ?? 0) + 1);
    previewWarehouses.set(
      shift.warehouse_name,
      (previewWarehouses.get(shift.warehouse_name) ?? 0) + 1,
    );
  }
  const metrics: Analytics = {
    total: rows.length,
    series: [...previewSeries]
      .map(([period, count]) => ({ period, count }))
      .sort((a, b) => a.period.localeCompare(b.period)),
    warehouses: [...previewWarehouses].map(([warehouse, count]) => ({
      warehouse,
      count,
    })),
  };
  return (
    <>
      <PageHeading
        eyebrow="REGISTRATION REPORTS"
        title="Response analytics"
        description="Review registrations by date and warehouse, and export worker responses."
      />
      <Card className="mb-5 flex flex-wrap items-end gap-3 p-4">
        <label className="space-y-1 text-xs font-medium">
          Date range
          <Select
            label="Analytics date range"
            value={preset}
            onChange={(e) => choose(e.target.value)}
          >
            {[
              ["day", "Today"],
              ["week", "This week"],
              ["month", "This month"],
              ["year", "This year"],
              ["custom", "Custom dates"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs font-medium">
          From
          <Input
            aria-label="Analytics from date"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPreset("custom");
            }}
          />
        </label>
        <label className="space-y-1 text-xs font-medium">
          To
          <Input
            aria-label="Analytics to date"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPreset("custom");
            }}
          />
        </label>
        <label className="space-y-1 text-xs font-medium">
          Group by
          <Select
            label="Analytics interval"
            value={interval}
            onChange={(e) => setInterval(e.target.value as typeof interval)}
          >
            {["day", "week", "month", "year"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        </label>
      </Card>
      {!valid ? (
        <p role="alert" className="text-sm text-destructive">
          Choose a valid date range within ten years.
        </p>
      ) : (
        <>
          <div className="mb-5 grid gap-4 lg:grid-cols-3">
            <Card className="p-5">
              <p className="text-sm text-muted-foreground">
                Registrations in this range
              </p>
              <p className="mt-3 text-3xl font-semibold">
                {metrics?.total ?? 0}
              </p>
            </Card>
            <DataTable
              title={`By ${interval}`}
              rows={metrics?.series ?? []}
              columns={[
                { key: "period", label: "Period", value: (r) => r.period },
                {
                  key: "count",
                  label: "Registered",
                  value: (r) => r.count,
                },
              ]}
              rowKey={(r) => r.period}
            />
            <DataTable
              title="By warehouse"
              rows={metrics?.warehouses ?? []}
              columns={[
                {
                  key: "warehouse",
                  label: "Warehouse",
                  value: (r) => r.warehouse,
                },
                {
                  key: "count",
                  label: "Registered",
                  value: (r) => r.count,
                },
              ]}
              rowKey={(r) => r.warehouse}
            />
          </div>
          <DataTable
            title="Worker responses"
            rows={rows}
            rowKey={(r) => r.id}
            exportName={`registrations-${from}-${to}`}
            columns={[
              {
                key: "name",
                label: "Name",
                value: (r) => r.worker?.full_name ?? "",
              },
              {
                key: "arc",
                label: "ARC",
                value: (r) => r.worker?.arc_number ?? "",
              },
              {
                key: "email",
                label: "Email",
                value: (r) => r.worker?.email ?? "",
              },
              {
                key: "date",
                label: "Shift date",
                value: (r) => r.shift?.shift_date ?? "",
              },
              {
                key: "warehouse",
                label: "Warehouse",
                value: (r) => r.shift?.warehouse_name ?? "",
              },
              {
                key: "time",
                label: "Shift",
                value: (r) =>
                  r.shift
                    ? `${r.shift.start_time.slice(0, 5)}–${r.shift.end_time.slice(0, 5)}`
                    : "",
              },
              {
                key: "submitted",
                label: "Submitted",
                value: (r) => new Date(r.submitted_at).toLocaleString(),
              },
              {
                key: "answers",
                label: "Additional responses",
                wrap: true,
                value: (r) =>
                  Object.entries(r.answers ?? {})
                    .map(
                      ([key, value]) =>
                        `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`,
                    )
                    .join(" · "),
              },
            ]}
          />
        </>
      )}
    </>
  );
}
