import { WarehouseIcon } from "./WarehouseIcon";
import { Clock3, CalendarCheck2 } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { WarehouseMapLink } from "./WarehouseMapLink";
import { RegistrationDeadline } from "./RegistrationDeadline";
import { isBookable, remainingPlaces } from "@/lib/shift-rules";
import { money } from "@/lib/utils";
import type { Shift } from "@/lib/types";
import { Localized } from "@/lib/locale";
export function WarehouseBookingCards({
  shifts,
  selectedId,
  reason,
  onChoose,
}: {
  shifts: Shift[];
  selectedId: string;
  reason: string;
  onChoose: (s: Shift) => void;
}) {
  const groups = new Map<string, Shift[]>();
  for (const s of shifts) {
    const key = s.warehouse_id || s.warehouse_name;
    groups.set(key, [...(groups.get(key) || []), s]);
  }
  if (!groups.size)
    return (
      <Localized>
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No shifts are published for this date. Try another date or warehouse.
        </Card>
      </Localized>
    );
  return (
    <Localized>
      <div className="space-y-6">
        {[...groups].map(([key, rows]) => {
          const warehouse = rows[0];
          return (
            <section
              key={key}
              className="rounded-2xl border bg-card p-4 md:p-6"
              aria-label={warehouse.warehouse_name}
            >
              <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 data-no-translate className="flex items-center gap-3 text-lg font-semibold">
                    <WarehouseIcon />
                    {warehouse.warehouse_name}
                  </h2>

                </div>
                <WarehouseMapLink url={warehouse.google_map_url} />
              </header>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {rows
                  .sort((a, b) => a.start_time.localeCompare(b.start_time))
                  .map((s) => {
                    const places = remainingPlaces(s),
                      bookable = isBookable(s);
                    const full = places === 0 || s.status === "Full";
                    const state = full
                      ? "Full"
                      : !bookable
                        ? "Closed"
                        : reason
                          ? "Ineligible"
                          : s.slots_total !== null &&
                              s.reserved_count / s.slots_total >= 0.8
                            ? "Filling fast"
                            : "Open";
                    return (
                      <article
                        key={s.id}
                        className={`flex flex-col rounded-xl border p-4 transition-colors ${selectedId === s.id ? "border-primary bg-primary/5" : "bg-background"}`}
                      >
                        <div className="mb-3 flex items-start justify-end gap-2">
                          <span
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold ${state === "Open" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}
                          >
                            {state}
                          </span>
                        </div>
                        <p className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                          <Clock3 size={25} strokeWidth={2} className="shrink-0 text-primary" aria-hidden="true" />
                          {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                        </p>
                        {s.end_time <= s.start_time && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Ends next day
                          </p>
                        )}
                        <p className="mb-3 mt-4 text-2xl font-semibold text-primary">
                          {money(s.hourly_rate)}
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            / hour
                          </span>
                        </p>
                        <div className="mb-4 space-y-1 rounded-lg bg-muted/40 p-3 text-xs">
                          {Object.entries(s.bonuses || {}).length ? (
                            Object.entries(s.bonuses)
                              .sort(([a], [b]) => Number(a) - Number(b))
                              .map(([h, v]) => (
                                <p
                                  key={h}
                                  className="flex justify-between gap-2"
                                >
                                  <span>{h} hours</span>
                                  <strong>{v}</strong>
                                </p>
                              ))
                          ) : (
                            <p>No bonus configured</p>
                          )}
                        </div>
                        <p className="text-xs">
                          Places left:{" "}
                          <strong
                            title={places === null ? "Not Declared" : undefined}
                          >
                            {places === null ? "ND" : places}
                          </strong>
                        </p>
                        <RegistrationDeadline shift={s} />
                        {reason && bookable && (
                          <p className="mb-3 text-xs text-amber-700 dark:text-amber-300">
                            {reason}
                          </p>
                        )}
                        <Button
                          className="mt-auto w-full"
                          disabled={!bookable || !!reason}
                          onClick={() => onChoose(s)}
                        >
                          <CalendarCheck2 size={15} />
                          {selectedId === s.id ? "Selected" : "Book Shift"}
                        </Button>
                      </article>
                    );
                  })}
              </div>
            </section>
          );
        })}
      </div>
    </Localized>
  );
}
