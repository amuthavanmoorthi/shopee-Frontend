import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Worker } from "@/lib/types";

export function EmployeeDocumentButton({
  worker,
  kind,
}: {
  worker: Worker;
  kind: "arc" | "permit";
}) {
  const [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const path =
    kind === "arc" ? worker.arc_document : worker.work_permit_document;
  const label = kind === "arc" ? "ARC" : "work permit";
  async function view() {
    if (!path) return;
    setBusy(true);
    setError("");
    try {
      // Mock: the stored path is used directly as the document URL.
      setUrl(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <Button
        size="sm"
        variant="outline"
        disabled={!path || busy}
        onClick={() => void view()}
      >
        View {label}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <Dialog
        open={!!url}
        onOpenChange={(open) => {
          if (!open) setUrl("");
        }}
      >
        <DialogContent className="max-w-4xl">
          <DialogTitle>{label} document</DialogTitle>
          <DialogDescription>
            Uploaded document for {worker.full_name || worker.chinese_name}.
          </DialogDescription>
          {url &&
            (/\.pdf$/i.test(path || "") ? (
              <iframe
                title={`${label} document`}
                src={url}
                className="h-[65vh] w-full"
              />
            ) : (
              <img
                src={url}
                alt={`${label} document`}
                className="max-h-[65vh] w-full object-contain"
              />
            ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}
export function EmployeeProfileDetails({ worker: w }: { worker: Worker }) {
  // Mock: no OCR extraction records exist without a backend.
  const extraction = {
    data: null as { confirmed?: unknown; proposed?: unknown } | null,
  };
  const permit = (extraction.data?.confirmed ||
    extraction.data?.proposed ||
    {}) as Record<string, unknown>;
  const fields: [string, unknown][] = [
    ["English legal name", w.full_name],
    ["Chinese name", w.chinese_name],
    ["Gender", w.gender],
    ["Nationality", w.nationality],
    ["Date of birth", w.date_of_birth],
    ["ARC number", w.arc_number],
    ["ARC expiry date", w.arc_expiry_date],
    ["ARC review status", w.arc_review_status],
    ["Work permit document number", w.permit_number],
    ["Work permit start date", permit.start_date],
    ["Work permit expiry date", w.work_permit_expiry_date],
    ["Name printed on work permit", permit.full_name],
    ["Permit employer", permit.employer],
    ["Permit issue date", permit.issue_date],
    ["Permit category", permit.category],
    ["Work permit review status", w.permit_review_status],
    ["Email", w.email],
    ["Phone number", w.taiwan_phone],
    ["City", w.city],
    ["Emergency contact name", w.emergency_contact_name],
    ["Emergency contact phone", w.emergency_contact_phone],
    ["Approval status", w.compliance_status],
    ["Registered at", w.registered_at],
    ["Last updated", w.updated_at],
  ];
  return (
    <section
      className="my-5 rounded-xl border p-4"
      aria-label="Employee details"
    >
      <h2 className="mb-4 font-semibold">Employee details</h2>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words text-sm" data-no-translate>
              {typeof value === "string" && value.trim()
                ? value
                : "Not provided"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
