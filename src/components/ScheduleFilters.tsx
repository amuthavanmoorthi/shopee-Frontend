import { Input } from "./ui/input";
import { taiwanDate } from "@/lib/utils";
import { scheduleDateStatus } from "@/lib/schedule-status";
import type { Shift } from "@/lib/types";
import { ScheduleLegend } from "./ScheduleLegend";
export function ScheduleFilters({
  date,
  onDate,
  search,
  onSearch,
  shifts = [],
}: {
  date: string;
  onDate: (date: string) => void;
  search: string;
  onSearch: (value: string) => void;
  shifts?: Shift[];
}) {
  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Shift dates">
        {Array.from({ length: 10 }, (_, i) => taiwanDate(i)).map((d, i) => {
          const status = scheduleDateStatus(
            shifts.filter(
              (s) => s.shift_date === d && s.publication_status !== "draft",
            ),
          );
          return (
            <button
              key={d}
              aria-label={`Select ${d}`}
              aria-pressed={date === d}
              aria-describedby={`worker-date-status-${d}`}
              title={status.label || "No published shifts"}
              onClick={() => onDate(d)}
              className={`min-w-[96px] shrink-0 rounded-2xl border px-3 py-4 text-center ${status.className} ${date === d ? "worker-date-selected" : ""}`}
            >
              <span className="block text-[10px] uppercase opacity-75">
                {i === 0
                  ? "Today"
                  : new Date(d + "T12:00:00").toLocaleDateString("en", {
                      weekday: "short",
                    })}
              </span>
              <strong className="my-2 block text-xl">{d.slice(-2)}</strong>
              <span className="text-xs">
                {new Date(d + "T12:00:00").toLocaleDateString("en", {
                  month: "short",
                })}
              </span>
              <span
                id={`worker-date-status-${d}`}
                className="mt-2 block min-h-3 text-[9px] font-semibold uppercase"
              >
                {status.label || "No published shifts"}
                <span className="mt-1 block normal-case">
                  {
                    shifts.filter(
                      (s) =>
                        s.shift_date === d && s.publication_status !== "draft",
                    ).length
                  }{" "}
                  shifts
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <ScheduleLegend worker />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Warehouses · {date}</h2>
        <div className="flex flex-wrap gap-2">
          <Input
            className="w-44"
            aria-label="Shift date"
            type="date"
            value={date}
            onChange={(e) => onDate(e.target.value)}
          />
          <Input
            className="w-60"
            aria-label="Search warehouses"
            placeholder="Search warehouses…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
