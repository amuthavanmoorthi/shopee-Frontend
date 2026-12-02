import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import {
  editAllowanceEntry,
  type AllowanceEntry,
} from "@/lib/allowance-import";
export function AllowanceRateEditor({
  entry,
  preview,
  busy,
  error,
  onClose,
  onSave,
}: {
  entry: AllowanceEntry;
  preview: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (basic: number, subsidy: number) => void;
}) {
  const [basic, setBasic] = useState(String(entry.basic_pay)),
    [subsidy, setSubsidy] = useState(String(entry.allowance));
  let total: number | null = null,
    validation = "";
  try {
    if (!basic.trim() || !subsidy.trim())
      throw new Error("Enter both amounts, using 0 for no subsidy.");
    total = editAllowanceEntry(
      entry,
      Number(basic),
      Number(subsidy),
    ).hourly_rate;
  } catch (e) {
    validation = (e as Error).message;
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>Edit allowance rate</DialogTitle>
        <DialogDescription>
          {entry.work_date} - {entry.warehouse_name} / {entry.category} /{" "}
          {entry.shift_label} /{" "}
          {entry.start_time
            ? `${entry.start_time}-${entry.end_time}`
            : "Verify time"}
        </DialogDescription>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs">
            Base hourly pay (NT$)
            <Input
              aria-label="Edit base hourly pay"
              type="number"
              min="0"
              step="any"
              disabled={busy}
              value={basic}
              onChange={(e) => setBasic(e.target.value)}
            />
          </label>
          <label className="text-xs">
            Hourly subsidy (NT$)
            <Input
              aria-label="Edit hourly subsidy"
              type="number"
              min="0"
              step="any"
              disabled={busy}
              value={subsidy}
              onChange={(e) => setSubsidy(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-4 rounded-xl bg-primary/5 p-4">
          <p className="text-xs text-muted-foreground">
            Calculated total hourly pay
          </p>
          <strong
            className="mt-1 block text-2xl text-primary"
            aria-live="polite"
          >
            {total === null ? "Enter valid amounts" : `NT$${total} / hour`}
          </strong>
          <p className="mt-2 text-xs text-muted-foreground">
            {preview
              ? "This changes only the upload preview. Confirm the import to save it."
              : "This changes only this date and shift's allowance rate. Existing shifts are unchanged."}
          </p>
        </div>
        {(error || validation) && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error || validation}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || total === null}
            onClick={() => onSave(Number(basic), Number(subsidy))}
          >
            {busy ? "Saving..." : preview ? "Apply preview edit" : "Save rate"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
