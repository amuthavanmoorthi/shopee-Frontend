import { AdminPageTitle } from "@/components/AdminPageTitle";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loading, ErrorState } from "@/components/feedback";
import { useAttendancePerformance } from "@/lib/use-attendance-performance";
import { taiwanDate } from "@/lib/utils";
export function EmployeeLeaderboard() {
  const [month, setMonth] = useState(taiwanDate().slice(0, 7));
  const result = useAttendancePerformance(month);
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <AdminPageTitle
          title="Employee Leaderboard"
          description="Monthly registrations, confirmed slots and verified attendance. Ranked by attended shifts, then applied shifts."
        />
        <label className="text-xs">
          Leaderboard month
          <Input
            aria-label="Leaderboard month"
            className="mt-1 w-48"
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) setMonth(e.target.value);
            }}
          />
        </label>
      </header>
      <p className="text-xs text-muted-foreground">
        Registrations are confirmed immediately, so Applied and Confirmed
        currently match. Cancelled bookings are excluded. Attendance counts only
        saved, unambiguous ARC matches after a shift ends.
      </p>
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b p-4">
            <h2>Monthly employee performance ? {month}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/35">
                <tr>
                  {[
                    "Name (Chinese / English)",
                    "ARC number",
                    "Applied shifts",
                    "Confirmed shifts",
                    "Attended shifts",
                  ].map((c) => (
                    <th
                      key={c}
                      className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted-foreground"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.data?.length ? (
                  result.data.map((row) => (
                    <tr key={row.worker_id} className="border-t">
                      <td className="px-4 py-3" data-no-translate>
                        {[row.chinese_name, row.full_name]
                          .filter(Boolean)
                          .join(" / ") || "Name unavailable"}
                      </td>
                      <td className="px-4 py-3" data-no-translate>
                        {row.arc_number || "Not provided"}
                      </td>
                      <td className="px-4 py-3">{row.applied}</td>
                      <td className="px-4 py-3">{row.confirmed}</td>
                      <td className="px-4 py-3 font-semibold text-primary">
                        {row.attended}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-muted-foreground"
                    >
                      No active registrations for this month.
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
