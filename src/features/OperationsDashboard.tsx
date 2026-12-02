import { AdminPageTitle } from "@/components/AdminPageTitle";
import { useEffect, useId, useRef, useState } from "react";
import {
  Users,
  ClipboardCheck,
  CalendarDays,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  Download,
} from "lucide-react";
import { useRows } from "@/lib/data";
import { taiwanDate } from "@/lib/utils";
import { DataTable } from "@/components/DataTable";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/forms";
import { Loading } from "@/components/feedback";
import {
  monthPeriod,
  yearPeriod,
  monthlyRegistrations,
  precedingPeriod,
  summarizeOperations,
  type Operations,
  type Period,
} from "@/lib/operations-report";

const percent = (n: number | null) => (n === null ? "ND" : `${n.toFixed(1)}%`);
const palette = [
  "#f65a2c",
  "#3b82f6",
  "#10b981",
  "#a78bfa",
  "#f59e0b",
  "#ec4899",
];
function color(name: string) {
  return palette[
    [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % palette.length
  ];
}
function MonthlyCharts({
  data,
  label,
  monthly = false,
}: {
  data: Operations;
  label: string;
  monthly?: boolean;
}) {
  const legend = [...data.warehouses.map(w => ({ warehouse_name: w.warehouse_name, registrations: w.registrations }))];
  const series = monthly ? monthlyRegistrations(data.daily, label) : data.daily;
  const id = useId(),
    [selected, setSelected] = useState(""),
    [hovered, setHovered] = useState<number | null>(null);
  const chart = useRef<SVGSVGElement>(null);
  const [chartSize, setChartSize] = useState({ width: 600, height: 210 });
  useEffect(() => {
    const element = chart.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0)
        setChartSize((prev) =>
          prev.width === width && prev.height === height
            ? prev
            : { width, height },
        );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const max = Math.max(
      4,
      Math.ceil(Math.max(0, ...series.map((x) => x.count)) / 4) * 4,
    ),
    width = chartSize.width,
    height = chartSize.height;
  const points = series.map((d, i) => ({
    x: 35 + (i * (width - 55)) / Math.max(1, series.length - 1),
    y: height - 25 - (d.count / max) * (height - 55),
    ...d,
  }));
  const line = points.map((p) => `${p.x},${p.y}`).join(" "),
    total = data.registrations;
  let offset = 0;
  return (
    <div className="overview-charts grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Card className="overview-chart overview-registration-chart min-w-0 p-5">
        <header className="registration-chart-heading">
          <div>
            <h2 className="font-semibold">
              {monthly ? "Monthly registrations" : "Daily registrations"}
            </h2>
            <p>{label}</p>
          </div>
          <span className="registration-chart-total">
            {total.toLocaleString()} <small>registrations</small>
          </span>
        </header>
        <svg
          ref={chart}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full"
          role="img"
          aria-label={`${monthly ? "Work-month" : "Work-date"} registrations for ${label}`}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#f97316" stopOpacity=".65" />
              <stop offset="1" stopColor="#f97316" stopOpacity=".3" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((n) => (
            <g key={n}>
              <line
                x1="35"
                x2={width - 20}
                y1={height - 25 - n * (height - 55)}
                y2={height - 25 - n * (height - 55)}
                stroke="currentColor"
                opacity=".09"
              />
              <text
                x="5"
                y={height - 22 - n * (height - 55)}
                fontSize="10"
                fill="currentColor"
              >
                {Math.ceil(max * n)}
              </text>
            </g>
          ))}
          {points.length > 0 && (
            <polygon
              points={`35,${height - 25} ${line} ${points.at(-1)!.x},${height - 25}`}
              fill={`url(#${id})`}
            />
          )}
          <polyline
            points={line}
            fill="none"
            stroke="#ea580c"
            strokeWidth="2.5"
          />
          {points.map((p, i) => (
            <g key={monthly ? p.date.slice(0, 7) : p.date}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hovered === i ? 4.5 : 2.5}
                fill={hovered === i ? "var(--card)" : "#ff5100"}
                stroke="#ff5100"
                strokeWidth="2"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                aria-label={`${monthly ? p.date.slice(0, 7) : p.date}: ${p.count} registrations`}
              >
                <title>
                  {monthly ? p.date.slice(0, 7) : p.date} — {p.count}{" "}
                  registrations
                </title>
              </circle>
              {Array.from(
                { length: Math.min(monthly ? 12 : 5, points.length) },
                (_, tick) =>
                  Math.round(
                    (tick * (points.length - 1)) /
                      Math.max(
                        1,
                        Math.min(monthly ? 12 : 5, points.length) - 1,
                      ),
                  ),
              ).includes(i) && (
                <text
                  x={p.x}
                  y={height - 5}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                >
                  {new Date(p.date + "T12:00:00Z").toLocaleDateString("en", {
                    month: "short",
                    ...(monthly ? {} : { day: "numeric" as const }),
                    timeZone: "Asia/Taipei",
                  })}
                </text>
              )}
            </g>
          ))}
          {hovered !== null &&
            points[hovered] &&
            (() => {
              const p = points[hovered],
                x = Math.max(90, Math.min(width - 90, p.x));
              return (
                <g pointerEvents="none">
                  <line
                    x1={p.x}
                    x2={p.x}
                    y1="30"
                    y2={height - 25}
                    stroke="#ff5100"
                    strokeDasharray="3 3"
                  />
                  <rect
                    x={x - 80}
                    y="2"
                    width="160"
                    height="38"
                    rx="8"
                    fill="#ff5100"
                  />
                  <text
                    x={x}
                    y="17"
                    textAnchor="middle"
                    fill="white"
                    fontSize="10"
                  >
                    {monthly ? p.date.slice(0, 7) : p.date}
                  </text>
                  <text
                    x={x}
                    y="31"
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {p.count.toLocaleString()} registrations
                  </text>
                </g>
              );
            })()}
        </svg>
        <details className="mt-3 text-xs">
          <summary className="cursor-pointer text-muted-foreground">
            View {monthly ? "monthly" : "daily"} values
          </summary>
          <table className="mt-2 w-full">
            <thead>
              <tr>
                <th className="text-left">Work date</th>
                <th>Registrations</th>
              </tr>
            </thead>
            <tbody>
              {series.map((d) => (
                <tr key={monthly ? d.date.slice(0, 7) : d.date}>
                  <td>{monthly ? d.date.slice(0, 7) : d.date}</td>
                  <td className="text-center">{d.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </Card>
      <Card className="overview-chart min-w-0 p-5">
        <h2 className="font-semibold">Registrations by Warehouse — {label}</h2>
        <div className="overview-donut mx-auto my-5 w-48">
          <svg
            viewBox="0 0 120 120"
            role="img"
            aria-label={`${total} registrations by warehouse`}
          >
            <circle
              cx="60"
              cy="60"
              r="43"
              fill="none"
              stroke="currentColor"
              opacity=".08"
              strokeWidth="14"
            />
            {data.warehouses
              .filter((w) => w.registrations > 0)
              .map((w) => {
                const share = (w.registrations / Math.max(1, total)) * 270.18,
                  previous = offset;
                offset += share;
                return (
                  <circle
                    key={w.warehouse_name}
                    cx="60"
                    cy="60"
                    r="43"
                    fill="none"
                    stroke={color(w.warehouse_name)}
                    strokeWidth="14"
                    strokeDasharray={`${share} ${270.18 - share}`}
                    strokeDashoffset={-previous}
                    transform="rotate(-90 60 60)"
                    opacity={
                      !selected || selected === w.warehouse_name ? 1 : 0.3
                    }
                  />
                );
              })}
            <text
              x="60"
              y="58"
              textAnchor="middle"
              fontSize="22"
              fill="currentColor"
              fontWeight="600"
            >
              {total}
            </text>
            <text
              x="60"
              y="74"
              textAnchor="middle"
              fontSize="8"
              fill="currentColor"
            >
              Registrations
            </text>
          </svg>
        </div>
        {!total && (
          <p className="text-center text-xs text-muted-foreground">
            No registrations for selected period
          </p>
        )}
        {!legend.length && (
          <p className="mt-3 text-center text-xs text-muted-foreground">No warehouses added yet. Add a warehouse in Create Shifts &amp; Registrations.</p>
        )}
        <div className="overview-legend max-h-52 space-y-1 overflow-auto">
          {legend.map((w) => (
            <button
              key={w.warehouse_name}
              className="flex w-full items-center justify-between gap-3 rounded-lg p-2 text-left text-xs hover:bg-muted"
              onClick={() =>
                setSelected(
                  selected === w.warehouse_name ? "" : w.warehouse_name,
                )
              }
              aria-pressed={selected === w.warehouse_name}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: color(w.warehouse_name) }}
                />
                {w.warehouse_name}
              </span>
              <strong>
                {w.registrations} ·{" "}
                {total ? ((w.registrations / total) * 100).toFixed(1) : "0.0"}%
              </strong>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
function DailyExport() {
  const [date, setDate] = useState(taiwanDate()),
    [warehouse, setWarehouse] = useState(""),
    [shift, setShift] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const shifts = useRows("shifts", { eq: { shift_date: date }, size: 1000 });
  const warehouses = [
    ...new Map(
      (shifts.data?.rows ?? []).map((s) => [
        s.warehouse_id || s.warehouse_name,
        s.warehouse_name,
      ]),
    ).entries(),
  ];
  const rows = (shifts.data?.rows ?? []).filter(
    (s) => !warehouse || (s.warehouse_id || s.warehouse_name) === warehouse,
  );
  useEffect(() => {
    setWarehouse("");
    setShift("");
  }, [date]);
  async function download() {
    setBusy(true);
    setError("");
    try {
      const { loadShopeeExport } = await import("@/lib/load-shopee-export");
      const data = await loadShopeeExport({
        p_date: date,
        ...(warehouse ? { p_warehouse_id: warehouse } : {}),
        ...(shift ? { p_shift_id: shift } : {}),
      });
      const [{ buildShopeeWorkbook }, template] = await Promise.all([
        import("@/lib/shopee-workbook"),
        fetch(`${import.meta.env.BASE_URL}templates/shopee-registration.xlsx`),
      ]);
      if (!template.ok)
        throw new Error("The Shopee Excel template could not be loaded.");
      const bytes = buildShopeeWorkbook(
        new Uint8Array(await template.arrayBuffer()),
        data,
      );
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes).buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `Shopee_Registered_Workers_${date}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card className="overview-export p-5">
      <div className="overview-export-heading">
        <span className="overview-export-icon">
          <Download size={25} />
        </span>
        <div>
          <h2 className="font-semibold">
            Export Registration Data (Daily Excel)
          </h2>
          <p>Download workers for a date, warehouse and shift.</p>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <label className="space-y-1 text-xs">
          Date *
          <Input
            aria-label="Export work date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-xs">
          Warehouse
          <Select
            label="Export warehouse"
            value={warehouse}
            onChange={(e) => {
              setWarehouse(e.target.value);
              setShift("");
            }}
          >
            <option value="">All Warehouses</option>
            {warehouses.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-xs">
          Shift
          <Select
            label="Export shift"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
          >
            <option value="">All Shifts</option>
            {rows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.warehouse_name} · {s.start_time.slice(0, 5)}–
                {s.end_time.slice(0, 5)}
              </option>
            ))}
          </Select>
        </label>
        <Button
          className="self-end"
          disabled={!date || busy}
          onClick={() => void download()}
        >
          <Download size={16} />
          {busy ? "Exporting…" : "Export Excel"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Downloads use the Shopee headquarters template. Missing transport,
        residence and training details stay blank for review. An empty roster
        exports the formatted headers only.
      </p>
    </Card>
  );
}
export function OperationsDashboard() {
  const today = taiwanDate();
  const [mode, setMode] = useState<"daily" | "monthly" | "custom">("daily");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const [custom, setCustom] = useState<Period>({
    from: today.slice(0, 7) + "-01",
    to: today,
  });
  const period =
    mode === "monthly"
      ? yearPeriod(year)
      : mode === "daily"
        ? monthPeriod(month || today.slice(0, 7))
        : custom;
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(period.from) &&
    /^\d{4}-\d{2}-\d{2}$/.test(period.to) &&
    period.to >= period.from &&
    (Date.parse(period.to) - Date.parse(period.from)) / 86400000 < 366;
  const previous = valid
    ? mode === "monthly"
      ? yearPeriod(String(Number(year) - 1).padStart(4, "0"))
      : precedingPeriod(period, mode === "daily")
    : { from: today, to: today };
  const shifts = useRows("shifts", { size: 1000 });
  const workers = useRows("workers", { size: 1000 });
  const bookings = useRows("bookings", { size: 1000 });
  const report =
    valid && shifts.data && workers.data && bookings.data
      ? {
          current: summarizeOperations(
            period,
            shifts.data.rows,
            workers.data.rows,
            bookings.data.rows,
          ),
          previous: summarizeOperations(
            previous,
            shifts.data.rows,
            workers.data.rows,
            bookings.data.rows,
          ),
        }
      : undefined;
  const data = report?.current,
    prior = report?.previous;
  const formatDate = (date: string) =>
    new Date(date + "T12:00:00Z").toLocaleDateString("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Taipei",
    });
  const label =
    mode === "monthly"
      ? year
      : mode === "daily"
        ? new Date(period.from + "T12:00:00Z").toLocaleDateString("en", {
            month: "long",
            year: "numeric",
            timeZone: "Asia/Taipei",
          })
        : `${formatDate(period.from)} - ${formatDate(period.to)}`;
  const comparison =
    mode === "monthly"
      ? String(Number(year) - 1)
      : mode === "daily"
        ? new Date(previous.from + "T12:00:00Z").toLocaleDateString("en", {
            month: "short",
            year: "numeric",
            timeZone: "Asia/Taipei",
          })
        : "previous period";
  return (
    <div className="operations-overview space-y-5">
      <header className="overview-heading">
        <AdminPageTitle title="Overview" />
        <div className="overview-report-controls">
          <div
            className="overview-period-tabs"
            role="group"
            aria-label="Reporting period"
          >
            {(["daily", "monthly", "custom"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
          {mode === "monthly" ? (
            <Input
              aria-label="Reporting year"
              type="number"
              min="1901"
              max="9998"
              value={year}
              onChange={(e) => {
                if (
                  /^\d{4}$/.test(e.target.value) &&
                  Number(e.target.value) > 1900 &&
                  Number(e.target.value) < 9999
                )
                  setYear(e.target.value);
              }}
            />
          ) : mode === "daily" ? (
            <Input
              aria-label="Reporting month"
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
            />
          ) : (
            <div className="overview-custom-dates">
              <Input
                aria-label="Report from date"
                type="date"
                value={custom.from}
                onChange={(e) => setCustom({ ...custom, from: e.target.value })}
              />
              <span>to</span>
              <Input
                aria-label="Report to date"
                type="date"
                value={custom.to}
                onChange={(e) => setCustom({ ...custom, to: e.target.value })}
              />
            </div>
          )}
        </div>
      </header>
      {!valid ? (
        <p role="alert">Choose a valid date range of up to 366 days.</p>
      ) : !data || !prior ? (
        <Loading />
      ) : (
        <>
          <div className="overview-metrics grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total Workers",
                value: data.total_workers,
                previous: prior.total_workers,
                icon: Users,
                tone: "orange",
                note: "Worker accounts at period-end",
                rate: false,
              },
              {
                label: "Registration Rate",
                value: data.registration_rate,
                previous: prior.registration_rate,
                icon: ClipboardCheck,
                tone: "amber",
                note: "Active bookings ÷ declared capacity",
                rate: true,
              },
              {
                label: "Capacity Utilization",
                value: data.capacity_utilization,
                previous: prior.capacity_utilization,
                icon: CalendarDays,
                tone: "blue",
                note: "Completed bookings ÷ declared capacity on completed shifts",
                rate: true,
              },
              {
                label: `New Employees (${label})`,
                value: data.new_employees,
                previous: prior.new_employees,
                icon: UserPlus,
                tone: "green",
                note: "New worker accounts in selected period",
                rate: false,
              },
            ].map(
              ({ label, value, previous, icon: Icon, tone, note, rate }) => {
                const change =
                  value === null || previous === null ? null : value - previous;
                return (
                  <Card
                    key={label}
                    className={`overview-kpi overview-kpi-${tone}`}
                    title={note}
                  >
                    <span className="overview-kpi-icon">
                      <Icon size={29} />
                    </span>
                    <div className="overview-kpi-content">
                      <h2>{label}</h2>
                      <p className="overview-kpi-value">
                        {rate ? percent(value) : value?.toLocaleString()}
                      </p>
                      <p
                        className={`overview-kpi-change ${change !== null && change < 0 ? "is-negative" : ""}`}
                        title={`${note}. Compared with ${comparison}`}
                      >
                        {change === null ? (
                          <span className="text-muted-foreground">
                            ND · No comparable capacity
                          </span>
                        ) : (
                          <>
                            {change < 0 ? (
                              <ArrowDownRight size={14} />
                            ) : (
                              <ArrowUpRight size={14} />
                            )}
                            <strong>
                              {change > 0 ? "+" : ""}
                              {rate
                                ? change.toFixed(1) + " pp"
                                : change.toLocaleString()}
                            </strong>
                            <span>(vs. {comparison})</span>
                          </>
                        )}
                      </p>
                    </div>
                    <svg
                      className="overview-kpi-wave"
                      viewBox="0 0 180 70"
                      aria-hidden="true"
                    >
                      <path
                        d="M0 70 C35 70 30 35 58 42 S98 0 135 16 S166 2 180 10 V70Z"
                        fill="currentColor"
                      />
                    </svg>
                  </Card>
                );
              },
            )}
          </div>
          <MonthlyCharts
            key={mode}
            data={data}
            label={label}
            monthly={mode === "monthly"}
          />
          <DataTable
            title={`${mode === "monthly" ? "Yearly" : mode === "daily" ? "Monthly" : "Period"} Summary by Warehouse (${label})`}
            rows={data.warehouses}
            rowKey={(w) => w.warehouse_name}
            empty="No published shifts or registrations for this period"
            columns={[
              {
                key: "warehouse",
                label: "Warehouse",
                value: (w) => w.warehouse_name,
                render: (w) => (
                  <span className="overview-warehouse-name">
                    <Building2
                      size={17}
                      style={{ color: color(w.warehouse_name) }}
                    />
                    {w.warehouse_name}
                  </span>
                ),
              },
              { key: "shifts", label: "Shifts", value: (w) => w.shifts },
              {
                key: "registrations",
                label: "Registrations",
                value: (w) => w.registrations,
              },
              {
                key: "capacity",
                label: "Capacity",
                value: (w) => w.capacity ?? "ND",
                render: (w) => (
                  <span
                    title={
                      w.undeclared_shifts
                        ? `${w.undeclared_shifts} shifts have undeclared capacity`
                        : undefined
                    }
                  >
                    {w.capacity?.toLocaleString() ?? "ND"}
                  </span>
                ),
              },
              {
                key: "rate",
                label: "Registration Rate",
                value: (w) =>
                  w.declared_capacity
                    ? (w.declared_registrations / w.declared_capacity) * 100
                    : -1,
                render: (w) => {
                  const rate = w.declared_capacity
                    ? (w.declared_registrations / w.declared_capacity) * 100
                    : null;
                  return (
                    <span className="overview-rate">
                      <span className="overview-rate-track">
                        <span
                          style={{ width: `${Math.min(100, rate ?? 0)}%` }}
                        />
                      </span>
                      <strong>{percent(rate)}</strong>
                    </span>
                  );
                },
              },
            ]}
          />
        </>
      )}
      <DailyExport />
    </div>
  );
}
