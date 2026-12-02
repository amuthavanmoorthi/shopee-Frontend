import { Link } from "react-router-dom";
import { Flame, ArrowRight } from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { WarehouseMapLink } from "./WarehouseMapLink";
import { hotJobs, remainingPlaces } from "@/lib/shift-rules";
import { money } from "@/lib/utils";
import type { Shift } from "@/lib/types";
import { Localized } from "@/lib/locale";
export function HotJobs({ shifts }: { shifts: Shift[] }) {
  const jobs = hotJobs(shifts);
  return (
    <Localized>
      <section aria-label="Hot Jobs" className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-semibold">
            <Flame className="text-primary" size={19} />
            Hot Jobs — Top 3 Highest Earning Shifts
          </h2>
          <Link
            to="/shift-registration"
            className="text-xs font-medium text-primary"
          >
            View all →
          </Link>
        </header>
        {!jobs.length ? (
          <Card className="p-6 text-sm text-muted-foreground">
            No hot shifts available right now.{" "}
            <Link className="text-primary" to="/shift-registration">
              Browse shifts
            </Link>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {jobs.map(({ shift: s, bonus, potential }, i) => (
              <Card
                key={s.id}
                className={`hot-job flex flex-col p-4 ${i === 0 ? "border-primary/30 bg-primary/5" : ""}`}
              >
                <span className="mb-3 text-xs font-semibold text-primary">
                  {["🥇 #1 Hottest", "🥈 #2 Trending", "🥉 #3 Great Pay"][i]}
                </span>
                <h3 data-no-translate className="font-semibold">
                  {s.warehouse_name}
                </h3>
                <p className="my-2 text-xs text-muted-foreground">
                  {s.shift_date} · {s.start_time.slice(0, 5)}–
                  {s.end_time.slice(0, 5)}
                  {s.end_time <= s.start_time ? " (+1 day)" : ""}
                </p>
                <p className="text-lg font-semibold text-primary">
                  {money(s.hourly_rate)} / hour
                </p>
                <p className="my-2 text-xs">12h bonus: +{money(bonus)}</p>
                <div className="mb-3 rounded-lg border bg-card p-3">
                  <span className="block text-[10px] text-muted-foreground">
                    Potential 12h earnings
                  </span>
                  <strong className="text-xl">{money(potential)}</strong>
                </div>
                <p className="mb-3 text-xs">
                  Places left: {remainingPlaces(s) ?? "ND"}
                </p>
                <WarehouseMapLink url={s.google_map_url} />
                <Button className="mt-4 w-full" asChild>
                  <Link
                    to={`/shift-registration?date=${s.shift_date}&shift=${s.id}`}
                  >
                    View / Book Shift <ArrowRight size={14} />
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </Localized>
  );
}
