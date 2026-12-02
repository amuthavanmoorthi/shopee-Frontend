import { allowanceDates, type AllowanceEntry } from "@/lib/allowance-import";
import { WarehouseIcon } from "./WarehouseIcon";
import { Pencil, LockKeyhole } from "lucide-react";
import { taiwanDate } from "@/lib/utils";
const seriesKey = (row: AllowanceEntry) =>
  JSON.stringify([row.category, row.shift_label, row.start_time, row.end_time]);
export function AllowanceRateCards({
  entries,
  preview,
  month,
  allowPastEdits,
  onEdit,
}: {
  entries: AllowanceEntry[];
  preview: boolean;
  month: string;
  allowPastEdits: boolean;
  onEdit: (row: AllowanceEntry) => void;
}) {
  const names = [...new Set(entries.map((row) => row.warehouse_name))],
    today = taiwanDate();
  const days = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0),
  ).getUTCDate();
  const dates = Array.from(
    { length: days },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
  );
  if (!entries.length)
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        {preview
          ? "No uploaded rates match this month and category."
          : "No saved rates match this month and category."}
      </div>
    );
  return (
    <div className="space-y-5">
      {names.map((name) => {
        const rows = entries.filter((row) => row.warehouse_name === name),
          sources = [
            ...new Set(rows.map((row) => row.source_warehouse)),
          ].filter((source) => source !== name);
        const series = [
            ...new Map(rows.map((row) => [seriesKey(row), row])).values(),
          ],
          lookup = new Map(
            rows.map((row) => [
              JSON.stringify([seriesKey(row), row.work_date]),
              row,
            ]),
          );
        return (
          <section
            key={name}
            className="min-w-0 overflow-hidden rounded-xl border bg-card"
            aria-label={`Allowance rates for ${name}`}
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <WarehouseIcon size={32} />
                <div>
                  <h3 className="text-sm font-bold">{name}</h3>
                  {sources.length > 0 && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Source: {sources.join(", ")}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {series.length} shift types / {days} dates
              </span>
            </header>
            <div
              className="overflow-auto"
              role="region"
              aria-label={`Monthly rate matrix for ${name}`}
              tabIndex={0}
            >
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-20 min-w-44 border-r bg-card px-3 py-3 text-[11px] text-muted-foreground">
                      Category / Shift / Time
                    </th>
                    {dates.map((date) => (
                      <th
                        key={date}
                        className={`min-w-[64px] border-r px-2 py-2 text-center text-[11px] ${date === today ? "bg-primary/10 text-primary" : "bg-muted/30 text-muted-foreground"}`}
                      >
                        <span className="block font-semibold">
                          {date.slice(5)}
                        </span>
                        <span className="mt-1 block text-[10px] font-normal">
                          {new Date(date + "T12:00:00Z").toLocaleDateString(
                            "en",
                            { weekday: "short", timeZone: "Asia/Taipei" },
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {series.map((sample) => (
                    <tr key={seriesKey(sample)} className="border-t">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 min-w-44 max-w-56 border-r bg-card px-3 py-3 align-top font-normal"
                      >
                        <span className="block text-[10px] text-muted-foreground">
                          {sample.category}
                        </span>
                        <strong className="mt-1 block max-w-48 text-xs font-medium">
                          {sample.shift_label}
                        </strong>
                        <span
                          className={`mt-1 block whitespace-nowrap text-[11px] ${sample.start_time ? "text-muted-foreground" : "text-amber-700 dark:text-amber-300"}`}
                        >
                          {sample.start_time
                            ? `${sample.start_time}-${sample.end_time}`
                            : "Verify time"}
                        </span>
                      </th>
                      {dates.map((date) => {
                        const row = lookup.get(
                          JSON.stringify([seriesKey(sample), date]),
                        );
                        if (!row)
                          return (
                            <td
                              key={date}
                              className="border-r p-2 text-center text-muted-foreground"
                            >
                              -
                            </td>
                          );
                        const locked = !allowPastEdits && date < today,
                          special = !/\u6392\u9664/.test(row.date_group) && allowanceDates(row.date_group, month).length < days;
                        return (
                          <td
                            key={date}
                            className="border-r p-1 text-center"
                          >
                            <button
                              type="button"
                              disabled={locked}
                              aria-label={`Edit rate for ${name} ${row.category} ${row.shift_label} ${row.start_time || "unspecified time"} on ${date}: ${row.hourly_rate}`}
                              title={`${row.basic_pay} + ${row.allowance} = ${row.hourly_rate}. ${row.date_group}. ${locked ? "Past saved rate is locked." : "Click to edit."}`}
                              onClick={() => onEdit(row)}
                              className="group w-full rounded-lg px-1 py-2 hover:bg-primary/10 focus-visible:outline focus-visible:outline-primary disabled:cursor-default"
                            >
                              <strong
                                className={`block text-sm font-bold tabular-nums ${special ? "text-primary" : "text-foreground"}`}
                              >
                                {row.hourly_rate}
                              </strong>
                              <span className="mt-1 block whitespace-nowrap text-[9px] tabular-nums text-muted-foreground">
                                {row.basic_pay} + {row.allowance}
                              </span>
                              <span className="mt-1 flex h-3 items-center justify-center gap-1 text-[9px] text-muted-foreground">
                                {locked ? (
                                  <LockKeyhole size={10} />
                                ) : (
                                  <Pencil size={10} />
                                )}{" "}
                                {locked ? "Locked" : "Edit"}
                                {row.manual_override && <span className="sr-only">Edited</span>}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
