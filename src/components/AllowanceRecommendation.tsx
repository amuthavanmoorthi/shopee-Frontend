import { Clock, Check } from "lucide-react";
import { useAllowanceMonth } from "@/lib/use-daily-allowances";
import { allowanceKey, allowanceRecommendations, isTemporaryDispatch } from "@/lib/allowance-import";
export function AllowanceRecommendation({ date, warehouseId, warehouseName, start, end, hourlyRate, onUse }: {
  date: string; warehouseId?: string; warehouseName: string; start: string; end: string; hourlyRate: number | null;
  onUse: (row: { start_time: string; end_time: string; hourly_rate: number | null }) => void;
}) {
  const result = useAllowanceMonth(date.slice(0, 7));
  const rows = allowanceRecommendations(result.data?.entries || [], date, { id: warehouseId, name: warehouseName })
    .filter(row => isTemporaryDispatch(row.category));
  const defaults = [["22:00", "07:00"], ["07:00", "16:00"], ["08:00", "17:00"], ["11:00", "15:00"], ["16:00", "01:00"], ["00:00", "04:00"]];
  const choices: { start_time: string; end_time: string; hourly_rate: number | null; shift_label: string; key: string }[] = rows.length
    ? rows.map(row => ({ ...row, key: allowanceKey(row) }))
    : defaults.map(([start_time, end_time]) => ({ start_time, end_time, hourly_rate: null, shift_label: "", key: `${start_time}-${end_time}` }));
  return <section className="min-w-0 rounded-xl border border-primary/20 bg-primary/5 p-3" aria-label={`Shift suggestions for ${warehouseName}`}>
    <h3 className="text-xs font-semibold">Suggested shifts</h3>
    <div className="mt-2 grid min-w-0 gap-2">
      {choices.map(row => {
        const valid = !!row.start_time && !!row.end_time;
        const selected = valid && start === row.start_time && end === row.end_time && (row.hourly_rate === null || hourlyRate === row.hourly_rate);
        return <button key={row.key} type="button" disabled={!valid} aria-pressed={selected}
          aria-label={`Use suggested shift ${row.start_time || "unspecified"}-${row.end_time || "unspecified"}, ${row.hourly_rate === null ? "enter hourly pay manually" : `NT$${row.hourly_rate} per hour`}, ${row.shift_label}`}
          onClick={() => onUse(row)}
          className={`flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-left disabled:opacity-50 ${selected ? "border-primary bg-primary/10" : "bg-card hover:border-primary/60"}`}>
          <span className="min-w-0"><span className="flex items-center gap-1 text-xs font-semibold"><Clock size={14} />{valid ? `${row.start_time} - ${row.end_time}` : "Time not specified"}</span><span className="mt-1 block text-[10px] text-muted-foreground">{row.shift_label}{!valid ? " ? Set times manually" : ""}</span></span>
          <span className="flex items-center gap-1 text-xs font-semibold text-primary">{row.hourly_rate !== null ? `NT$${row.hourly_rate}/hr` : ""}{selected && <Check size={14} />}</span>
        </button>;
      })}
    </div>
    <p className="mt-2 text-[10px] text-muted-foreground">{rows.length ? "Click to fill times and hourly pay. Save shift afterward." : "Click to fill times. Enter hourly pay, then Save shift."}</p>
  </section>;
}
