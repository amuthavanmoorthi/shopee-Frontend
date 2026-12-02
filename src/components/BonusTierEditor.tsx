import { Plus, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input, Textarea } from "./ui/input";
import { bonusAmount } from "@/lib/shift-rules";

export type BonusEditorValue = {
  tiers: { hours: string; amount: string }[];
  notes: string;
};
type BonusSource = { bonuses: Record<string, string>; bonus_notes: string };
export function bonusEditorFromRows(rows: BonusSource[]): BonusEditorValue {
  const first = rows[0];
  const uniform =
    first &&
    rows.every(
      (r) =>
        JSON.stringify(Object.entries(r.bonuses).sort()) ===
          JSON.stringify(Object.entries(first.bonuses).sort()) &&
        r.bonus_notes === first.bonus_notes,
    );
  const saved = uniform ? first.bonuses : {};
  const hours = [
    ...new Set(["8", "9", "10", "11", "12", ...Object.keys(saved)]),
  ];
  return {
    tiers: hours.map((hours) => ({
      hours,
      amount:
        saved[hours] !== undefined && bonusAmount(saved[hours]) !== null
          ? String(bonusAmount(saved[hours]))
          : "",
    })),
    notes: uniform ? first.bonus_notes : "",
  };
}
export function bonusPayload(value: BonusEditorValue) {
  const bonuses: Record<string, string> = {};
  for (const tier of value.tiers.filter((t) => t.amount.trim() !== "")) {
    if (
      !/^(?:[1-9]|1\d|2[0-4])$/.test(tier.hours) ||
      !/^\d+(?:\.\d{1,2})?$/.test(tier.amount) ||
      !Number.isFinite(Number(tier.amount))
    )
      throw new Error(
        "Use 1–24 whole hours and non-negative bonus amounts with up to two decimal places.",
      );
    if (Object.hasOwn(bonuses, tier.hours))
      throw new Error("Each bonus-hour tier must be unique.");
    bonuses[tier.hours] = `NT$${Number(tier.amount)}`;
  }
  return { bonuses, bonus_notes: value.notes };
}
export function BonusTierEditor({
  value,
  onChange,
  onApply,
  onClear,
  mixed = false,
}: {
  value: BonusEditorValue;
  onChange: (value: BonusEditorValue) => void;
  onApply: () => void;
  onClear: () => void;
  mixed?: boolean;
}) {
  function patch(
    index: number,
    change: Partial<BonusEditorValue["tiers"][number]>,
  ) {
    onChange({
      ...value,
      tiers: value.tiers.map((t, i) => (i === index ? { ...t, ...change } : t)),
    });
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Set the additional bonus for each completed-hours tier. Hourly pay
        remains separate. Leave an amount blank when that tier is not offered.
      </p>
      {mixed && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
          The selected shifts have different saved bonuses. Their current values
          stay unchanged until you apply a replacement below.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {value.tiers.map((tier, i) => (
          <div key={i} className="rounded-xl border bg-background/40 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <strong className="text-sm">
                {tier.hours ? `${tier.hours} hours` : "Custom tier"}
              </strong>
              <Button
                size="icon"
                variant="ghost"
                className="size-7"
                aria-label={`Remove bonus tier ${i + 1}`}
                onClick={() =>
                  onChange({
                    ...value,
                    tiers: value.tiers.filter((_, index) => index !== i),
                  })
                }
              >
                <Trash2 size={14} />
              </Button>
            </div>
            <label className="block text-xs">
              Completed hours
              <Input
                aria-label={`Bonus tier ${i + 1} hours`}
                type="number"
                min={1}
                max={24}
                step={1}
                value={tier.hours}
                onChange={(e) => patch(i, { hours: e.target.value })}
              />
            </label>
            <label className="mt-3 block text-xs">
              Bonus (NT$)
              <Input
                aria-label={`Bonus tier ${i + 1} amount`}
                type="number"
                min={0}
                step="0.01"
                placeholder="Not offered"
                value={tier.amount}
                onChange={(e) => patch(i, { amount: e.target.value })}
              />
            </label>
          </div>
        ))}
      </div>
      <Button
        variant="outline"
        onClick={() =>
          onChange({
            ...value,
            tiers: [...value.tiers, { hours: "", amount: "" }],
          })
        }
      >
        <Plus size={14} />
        Add custom tier
      </Button>
      <label className="block text-xs">
        Bonus eligibility notes
        <Textarea
          className="mt-2"
          aria-label="Bonus eligibility notes"
          placeholder="Eligibility and payout notes shown to workers"
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={onApply}>
          Apply bonus configuration
        </Button>
        <Button variant="ghost" onClick={onClear}>
          No bonus
        </Button>
      </div>
    </div>
  );
}
