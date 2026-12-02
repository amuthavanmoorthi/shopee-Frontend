import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { AdminPageTitle } from "@/components/AdminPageTitle";
import { ScheduleMonthNavigation } from "@/components/ScheduleCalendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ErrorState, Loading } from "@/components/feedback";
import { useAuth } from "@/lib/auth";
import { taiwanDate } from "@/lib/utils";
import { loadShopeeExport } from "@/lib/load-shopee-export";
import { buildShopeeWorkbook, shopeeCells } from "@/lib/shopee-workbook";
import { shopeeHeaders, shopeeEnglishHeaders } from "@/lib/shopee-columns";

export function DailyRegistrations() {
  const { profile } = useAuth();
  const [date, setDate] = useState(taiwanDate());
  const [month, setMonth] = useState(date.slice(0, 7));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const roster = useQuery({
    queryKey: [profile?.id, "daily-registration-export", date],
    enabled: !!profile,
    queryFn: () => loadShopeeExport({ p_date: date }),
  });
  const [shuttle, setShuttle] = useState<Record<string, boolean>>({});
  const [training, setTraining] = useState<Record<string, boolean>>({});
  const trainingKey = (row: NonNullable<typeof roster.data>[number]) =>
    JSON.stringify([
      row.work_date,
      row.arc_number,
      row.full_name,
      row.warehouse_name,
      row.start_time,
      row.end_time,
    ]);
  const rows = (roster.data || []).map((row) => ({
    ...row,
    shuttle_bus: shuttle[trainingKey(row)] ?? row.shuttle_bus ?? false,
    safety_training_completed:
      training[trainingKey(row)] ?? row.safety_training_completed ?? true,
  }));
  const first = new Date(month + "-01T12:00:00Z");
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  function selectDate(value: string) {
    if (!value) return;
    setDate(value);
    setMonth(value.slice(0, 7));
    setError("");
  }
  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `${import.meta.env.BASE_URL}templates/shopee-registration.xlsx`,
      );
      if (!response.ok)
        throw new Error("The Shopee Excel template could not be loaded.");
      const bytes = buildShopeeWorkbook(
        new Uint8Array(await response.arrayBuffer()),
        rows,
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
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <AdminPageTitle
        title="Employee registrations"
        description="Select a work date, review registered employees and download the Shopee Excel sheet."
      />
      <div className="daily-registration-layout">
        <Card className="daily-registration-calendar p-4">
          <ScheduleMonthNavigation month={month} onChange={setMonth} />
          <div
            className="grid grid-cols-7 gap-1"
            aria-label="Registration calendar"
          >
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span
                key={day}
                className="py-2 text-center text-[10px] text-muted-foreground"
              >
                {day}
              </span>
            ))}
            {Array.from({ length: first.getUTCDay() }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from(
              { length: days },
              (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
            ).map((day) => (
              <button
                key={day}
                aria-label={`Registrations for ${day}`}
                aria-pressed={date === day}
                onClick={() => selectDate(day)}
                className={`rounded-lg py-2 text-xs hover:bg-primary/10 focus-visible:outline focus-visible:outline-primary ${date === day ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}
              >
                {Number(day.slice(-2))}
              </button>
            ))}
          </div>
        </Card>
        <Card className="flex flex-col justify-center gap-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">Daily registration sheet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {date} - {rows.length} registration{rows.length === 1 ? "" : "s"}
            </p>
          </div>
          <label className="max-w-64 text-xs">
            Work date
            <Input
              type="date"
              aria-label="Registration work date"
              value={date}
              onChange={(e) => selectDate(e.target.value)}
            />
          </label>
          <Button
            className="w-fit"
            disabled={
              busy ||
              roster.isPending ||
              roster.isFetching ||
              !!roster.error
            }
            onClick={() => void download()}
          >
            <Download size={17} />
            {busy ? "Downloading..." : "Download Excel"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Shuttle bus defaults to No and safety training defaults to Yes;
            changes apply to this preview and download. Uses the supplied Shopee
            format. Cancelled registrations are excluded. Fields without saved
            information stay blank.
          </p>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </Card>
      </div>
      {roster.error ? (
        <ErrorState error={roster.error} retry={roster.refetch} />
      ) : roster.isPending ? (
        <Loading />
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b p-4">
            <h2 className="font-semibold">
              Shopee registration preview - {date}
            </h2>
          </div>
          <div
            className="overflow-x-auto"
            role="region"
            aria-label="Shopee registration sheet"
            tabIndex={0}
          >
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40">
                <tr>
                  {shopeeHeaders.map((header, i) => (
                    <th
                      key={i}
                      className="min-w-32 whitespace-pre-line border-r px-3 py-3 font-semibold"
                    >
                      <span className="block" lang="zh-Hant">
                        {header}
                      </span>
                      <span
                        className="mt-1 block text-[11px] font-normal text-muted-foreground"
                        lang="en"
                      >
                        {shopeeEnglishHeaders[i]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index} className="border-t">
                    {shopeeCells(row).map((cell, i) => (
                      <td
                        key={i}
                        className="whitespace-nowrap border-r px-3 py-3"
                        data-no-translate
                      >
                        {i === 10 ? (
                          <select
                            aria-label={`Shuttle bus for ${row.full_name} ${row.start_time.slice(0, 5)}`}
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                            value={row.shuttle_bus ? "yes" : "no"}
                            onChange={(e) =>
                              setShuttle((prev) => ({
                                ...prev,
                                [trainingKey(row)]: e.target.value === "yes",
                              }))
                            }
                          >
                            <option value="yes">Yes</option>
                            <option value="no">No</option>
                          </select>
                        ) : i === 17 ? (
                          <select
                            aria-label={`Safety training completed for ${row.full_name} ${row.start_time.slice(0, 5)}`}
                            className="rounded-lg border bg-background px-3 py-2 text-sm"
                            value={row.safety_training_completed ? "yes" : "no"}
                            onChange={(e) =>
                              setTraining((prev) => ({
                                ...prev,
                                [trainingKey(row)]: e.target.value === "yes",
                              }))
                            }
                          >
                            <option value="yes">Yes</option>
                            <option value="no">No</option>
                          </select>
                        ) : typeof cell === "number" ? (
                          new Date(Date.UTC(1899, 11, 30) + cell * 86400000)
                            .toISOString()
                            .slice(0, 10)
                        ) : (
                          cell
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={20} className="p-8 text-muted-foreground">
                      No registrations for this date. The Excel download will
                      contain the template headers.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
