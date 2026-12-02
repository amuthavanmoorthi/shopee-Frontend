import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui/button";
import { ScheduleLegend } from "./ScheduleLegend";
import { scheduleDateStatus } from "@/lib/schedule-status";
import { taiwanDate } from "@/lib/utils";
import { useLocale } from "@/lib/locale";
import type { Shift } from "@/lib/types";

export function ScheduleMonthNavigation({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const { language } = useLocale();
  const first = new Date(month + "-01T12:00:00Z");
  function move(offset: number) {
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + offset);
    onChange(next.toISOString().slice(0, 7));
  }
  return (
    <div className="mb-5 flex items-center justify-between">
      <Button
        aria-label="Previous month"
        variant="ghost"
        onClick={() => move(-1)}
      >
        <ChevronLeft />
      </Button>
      <h2 className="text-xl font-semibold">
        {first.toLocaleDateString(language === "zh" ? "zh-TW" : "en", {
          month: "long",
          year: "numeric",
          timeZone: "Asia/Taipei",
        })}
      </h2>
      <Button aria-label="Next month" variant="ghost" onClick={() => move(1)}>
        <ChevronRight />
      </Button>
    </div>
  );
}
export function ScheduleCalendarDates({
  month,
  rows,
  selectedDates,
  onSelect,
  disablePast = false,
  showLegend = true,
}: {
  month: string;
  rows: Shift[];
  selectedDates: string[];
  onSelect: (date: string) => void;
  disablePast?: boolean;
  showLegend?: boolean;
}) {
  const first = new Date(month + "-01T12:00:00Z");
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  return (
    <div>
      <div className="schedule-calendar-grid grid grid-cols-7 gap-2">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <span
            key={day}
            className="p-2 text-center text-xs text-muted-foreground"
          >
            {day}
          </span>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <span key={"empty" + i} />
        ))}
        {Array.from(
          { length: days },
          (_, i) => month + "-" + String(i + 1).padStart(2, "0"),
        ).map((date) => {
          const status = scheduleDateStatus(
            rows.filter((s) => s.shift_date === date),
          );
          return (
            <button
              key={date}
              disabled={disablePast && date < taiwanDate()}
              aria-label={`Select ${date}`}
              aria-pressed={selectedDates.includes(date)}
              className={`min-h-16 rounded-lg border p-2 text-sm disabled:opacity-30 ${status.className} ${selectedDates.includes(date) ? "schedule-selected" : ""}`}
              onClick={() => onSelect(date)}
            >
              {Number(date.slice(-2))}
              <span className="mt-1 block text-[9px]">{status.label}</span>
            </button>
          );
        })}
      </div>
      {showLegend && <ScheduleLegend draft />}
    </div>
  );
}
