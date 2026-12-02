import { AdminPageTitle } from "@/components/AdminPageTitle";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  ScheduleMonthNavigation,
  ScheduleCalendarDates,
} from "@/components/ScheduleCalendar";
import { ErrorState, Loading } from "@/components/feedback";
import { useLocale } from "@/lib/locale";
import { useScheduleRows } from "@/lib/use-schedule-rows";
import { taiwanDate } from "@/lib/utils";
import { AttendanceComparisonPanel } from "./AttendanceComparisonPanel";

export function AttendanceReconciliation() {
  const { language } = useLocale(),
    zh = language === "zh";
  const [month, setMonth] = useState(taiwanDate().slice(0, 7));
  const [date, setDate] = useState(taiwanDate());
  const schedules = useScheduleRows();
  const rows = schedules.data || [];
  const selected = rows.filter((s) => s.shift_date === date);
  const published = selected.filter((s) => s.publication_status !== "draft");
  return (
    <div className="schedule-workspace space-y-5">
      <AdminPageTitle
        title={zh ? "出勤核對" : "Attendance Reconciliation"}
        description="Compare registered employees with uploaded attendance lists."
      />
      {schedules.error ? (
        <ErrorState error={schedules.error} retry={schedules.refetch} />
      ) : schedules.isPending ? (
        <Loading />
      ) : (
        <Card className="schedule-calendar p-5">
          <ScheduleMonthNavigation month={month} onChange={setMonth} />
          <div className="schedule-calendar-layout">
            <ScheduleCalendarDates
              showLegend={false}
              month={month}
              rows={rows}
              selectedDates={[date]}
              onSelect={(value) => {
                setDate(value);
                requestAnimationFrame(() =>
                  document
                    .getElementById("attendance-date-details")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }}
            />
            <aside className="schedule-calendar-summary">
              <CalendarDays size={26} />
              <h3>
                {new Date(date + "T12:00:00Z").toLocaleDateString(
                  zh ? "zh-TW" : "en",
                  {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "Asia/Taipei",
                  },
                )}
              </h3>
              <div className="schedule-selected-dates">
                <div>
                  <strong>{zh ? "已發布班次" : "Published shifts"}</strong>
                  <span>{published.length}</span>
                </div>
                <div>
                  <strong>{zh ? "已發布倉庫" : "Published warehouses"}</strong>
                  <span>
                    {new Set(published.map((s) => s.warehouse_name)).size}
                  </span>
                </div>
                {selected.length > published.length && (
                  <div>
                    <strong>{zh ? "草稿班次" : "Draft shifts"}</strong>
                    <span>{selected.length - published.length}</span>
                  </div>
                )}
              </div>
              {!published.length && (
                <p>
                  {zh
                    ? "此日期尚無已發布班次。"
                    : "No published shifts on this date."}
                </p>
              )}
            </aside>
          </div>
        </Card>
      )}
      {!schedules.isPending && !schedules.error && (
        <AttendanceComparisonPanel key={date} date={date} shifts={published} />
      )}
    </div>
  );
}
