import { Localized } from "@/lib/locale";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
export function Status({ value }: { value: string }) {
  const good = [
      "Compliant",
      "Confirmed",
      "Completed",
      "Approved",
      "Present",
      "Active",
      "Open",
      "sent",
    ].includes(value),
    bad = [
      "Disqualified",
      "Suspended",
      "Rejected",
      "Absent",
      "Cancelled",
      "failed",
    ].includes(value);
  return (
    <Localized>
      {
        <Badge
          className={cn(
            "whitespace-nowrap",
            good
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : bad
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-amber-200 bg-amber-50 text-amber-700",
          )}
        >
          <span className="size-1.5 rounded-full bg-current" />
          {value.replaceAll("_", " ")}
        </Badge>
      }
    </Localized>
  );
}
