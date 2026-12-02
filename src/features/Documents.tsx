import { useEffect, useState } from "react";
import { FileCheck2, Upload, ExternalLink, Check, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/forms";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { notConnected } from "@/mocks/not-connected";
import type { Worker } from "@/lib/types";
import { daysRemaining } from "@/lib/utils";
import { Localized } from "@/lib/locale";
type Extraction = {
  id: string;
  status: string;
  proposed: Record<string, unknown>;
  confirmed: Record<string, string> | null;
  document_path: string;
};
const arcFields = [
  ["full_name", "English legal name"],
  ["chinese_name", "Chinese name / 中文姓名"],
  ["arc_number", "ARC number"],
  ["date_of_birth", "Date of birth"],
  ["gender", "Gender"],
  ["nationality", "Nationality"],
  ["expiry_date", "ARC expiry date"],
];
const permitFields = [
  ["permit_number", "Permit / approval number"],
  ["expiry_date", "Authorization end date"],
  ["full_name", "Printed name"],
  ["employer", "Employer"],
  ["issue_date", "Issue date"],
  ["start_date", "Authorization start date"],
  ["category", "Permit category"],
];
export function DocumentCard({
  worker,
  kind,
  admin = false,
}: {
  worker: Worker;
  kind: "arc" | "permit";
  admin?: boolean;
}) {
  const label = kind === "arc" ? "ARC card" : "work permit";
  const path =
    kind === "arc" ? worker.arc_document : worker.work_permit_document;
  const currentExpiry =
    kind === "arc" ? worker.arc_expiry_date : worker.work_permit_expiry_date;
  const reviewStatus =
    (kind === "arc" ? worker.arc_review_status : worker.permit_review_status) ||
    "Pending";
  const [busy, setBusy] = useState(false),
    [expiry, setExpiry] = useState(currentExpiry || ""),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<{ url: string; pdf: boolean } | null>(
      null,
    ),
    [reviewOpen, setReviewOpen] = useState(false),
    [reviewSource, setReviewSource] = useState<{
      url: string;
      pdf: boolean;
    } | null>(null),
    [values, setValues] = useState<Record<string, string>>({}),
    [confirmed, setConfirmed] = useState(false),
    [reading] = useState(false);
  useEffect(() => setExpiry(currentExpiry || ""), [currentExpiry]);
  // Mock: no OCR extraction records exist without a backend.
  const extraction = { data: null as Extraction | null };
  const e = extraction.data,
    fields = kind === "arc" ? arcFields : permitFields;
  useEffect(() => {
    if (!reviewOpen) return;
    const source = e?.confirmed || e?.proposed || {};
    setValues(
      Object.fromEntries(
        fields.map(([key]) => [
          key,
          typeof source[key] === "string"
            ? String(source[key])
            : key === "expiry_date"
              ? expiry
              : "",
        ]),
      ),
    );
    setConfirmed(false);
  }, [reviewOpen, e?.id]);
  // Mock: document paths are used directly as image/PDF URLs.
  async function signed(documentPath: string) {
    return { url: documentPath, pdf: /\.pdf$/i.test(documentPath) };
  }
  useEffect(() => {
    setReviewSource(reviewOpen && path ? { url: path, pdf: /\.pdf$/i.test(path) } : null);
  }, [reviewOpen, path]);
  async function view(documentPath = path) {
    if (!documentPath) return;
    setBusy(true);
    setError("");
    try {
      setPreview(await signed(documentPath));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function readDocument() {
    notConnected("Document reading (OCR)");
  }
  async function upload(file?: File, _back = false) {
    if (!file) return;
    notConnected("Document upload");
  }
  async function submitDetails() {
    setError("");
    if (!confirmed) {
      setError("Confirm that you checked the document details.");
      return;
    }
    setReviewOpen(false);
    notConnected("Document review submission");
  }
  async function decide(_decision: string) {
    notConnected(`${label[0].toUpperCase()}${label.slice(1)} review`);
  }
  const days = daysRemaining(currentExpiry),
    warnings = Array.isArray(e?.proposed.warnings) ? e.proposed.warnings : [];
  return (
    <Localized>
      <Card className="p-5" id={`document-${kind}`}>
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <FileCheck2 size={22} />
          </span>
          <span
            className={`rounded-md px-2 py-1 text-[10px] font-semibold ${reviewStatus === "Approved" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300"}`}
          >
            {path
              ? reviewStatus === "Approved"
                ? "APPROVED"
                : reviewStatus === "Rejected"
                  ? "ACTION REQUIRED"
                  : e?.status === "Confirmed"
                    ? "SUBMITTED"
                    : "PENDING REVIEW"
              : "UPLOAD REQUIRED"}
          </span>
        </div>
        <h3 className="mb-2 mt-4 font-semibold">
          {kind === "arc" ? "ARC card / 居留證" : "Work permit / 工作許可"}
        </h3>
        <p className="mb-3 text-xs text-muted-foreground">
          {!path
            ? "Upload a clear document with all corners visible."
            : currentExpiry
              ? `Expires ${currentExpiry}${days !== null && days < 0 ? " · Expired" : ""}`
              : "Expiry date needs review."}
        </p>
        {admin && (
          <label className="mb-3 block text-xs">
            Reviewed expiry date
            <Input
              aria-label={`Reviewed ${kind} expiry`}
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
            />
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          {!admin && (
            <Button asChild disabled={busy}>
              <label className="cursor-pointer">
                <Upload size={14} />
                {path
                  ? "Replace document"
                  : kind === "arc"
                    ? "Upload ARC"
                    : "Upload work permit"}
                <input
                  id={`upload-${kind}`}
                  aria-label={`Upload ${kind}`}
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  disabled={busy}
                  onChange={(e) => {
                    void upload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={busy || !path}
            aria-label={`View ${label}`}
            onClick={() => void view()}
          >
            <Eye size={14} />
            View document
          </Button>
          {path && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void readDocument()}
              >
                {reading ? "Reading document…" : "Read uploaded document"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => setReviewOpen(true)}
              >
                Review document details
              </Button>
            </>
          )}
          {kind === "arc" && !admin && (
            <Button asChild variant="outline" size="sm" disabled={busy}>
              <label className="cursor-pointer">
                Upload ARC back (if needed)
                <input
                  aria-label="Upload ARC back"
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  disabled={busy}
                  onChange={(e) => {
                    void upload(e.target.files?.[0], true);
                    e.target.value = "";
                  }}
                />
              </label>
            </Button>
          )}
          {kind === "arc" && worker.arc_back_document && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void view(worker.arc_back_document)}
            >
              View ARC back
            </Button>
          )}
        </div>
        <p className="mt-3 text-[10px] text-muted-foreground">
          JPG, PNG or PDF · up to 10 MB · Private document processing
        </p>
        {reading && (
          <p role="status" className="mt-3 text-sm">
            Reading your document securely…
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {admin && (
          <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
            <Button
              disabled={busy || !path}
              onClick={() => void decide("Approved")}
            >
              Approve {kind === "arc" ? "ARC card" : "work permit"}
            </Button>
            <Button
              variant="destructive"
              disabled={busy || !path}
              onClick={() => void decide("Rejected")}
            >
              Reject {kind === "arc" ? "ARC card" : "work permit"}
            </Button>
            <Button
              variant="ghost"
              disabled={busy || !path}
              onClick={() => void decide("Pending")}
            >
              Keep pending
            </Button>
          </div>
        )}
        {!path && admin && (
          <p className="mt-2 text-xs text-muted-foreground">
            The worker has not uploaded this document yet.
          </p>
        )}
        <Dialog
          open={!!preview}
          onOpenChange={(open) => {
            if (!open) setPreview(null);
          }}
        >
          <DialogContent className="max-w-5xl">
            <DialogTitle className="pr-8 text-lg font-semibold">
              {kind === "arc" ? "ARC card" : "Work permit"} · {worker.full_name}
            </DialogTitle>
            <DialogDescription className="my-3 text-xs text-muted-foreground">
              Check the name, document number and expiry date.
            </DialogDescription>
            {preview && (
              <>
                {preview.pdf ? (
                  <iframe
                    title={`${kind === "arc" ? "ARC card" : "Work permit"} preview`}
                    src={preview.url}
                    className="h-[60vh] w-full rounded-lg border bg-white"
                  />
                ) : (
                  <img
                    src={preview.url}
                    alt={`${label} uploaded by ${worker.full_name}`}
                    className="mx-auto max-h-[60vh] max-w-full rounded-lg object-contain"
                  />
                )}
                <Button variant="outline" className="mt-3" asChild>
                  <a
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={14} />
                    Open full size
                  </a>
                </Button>
              </>
            )}
          </DialogContent>
        </Dialog>
        <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
          <DialogContent className="max-w-4xl">
            <DialogTitle className="text-lg font-semibold">
              Review {label} details
            </DialogTitle>
            <DialogDescription className="my-3 text-xs text-muted-foreground">
              Confirm only information printed on your document. Missing values
              need manual review. Legal name and ARC changes require
              administrator approval.
            </DialogDescription>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border bg-muted/20 p-4">
                {reviewSource &&
                  (reviewSource.pdf ? (
                    <iframe
                      title="Original document for review"
                      src={reviewSource.url}
                      className="mb-4 h-[45vh] w-full rounded border bg-white"
                    />
                  ) : (
                    <img
                      alt="Original document for review"
                      src={reviewSource.url}
                      className="mb-4 max-h-[45vh] w-full rounded object-contain"
                    />
                  ))}
                <Button
                  variant="outline"
                  disabled={!path}
                  onClick={() => void view()}
                >
                  View original document
                </Button>
                {!admin && path && (
                  <Button
                    className="mt-3"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void readDocument()}
                  >
                    {reading ? "Reading document…" : "Read uploaded document"}
                  </Button>
                )}
                {warnings.map((warning, i) => (
                  <p
                    key={i}
                    className="mt-3 text-xs text-amber-700 dark:text-amber-300"
                  >
                    {String(warning)}
                  </p>
                ))}
                {e?.status === "Confirmed" && (
                  <p className="mt-3 text-xs">
                    Submitted for administrator review
                  </p>
                )}
              </div>
              <div className="space-y-3">
                {fields.map(([key, label]) => {
                  const current =
                    key === "expiry_date"
                      ? currentExpiry
                      : (worker as unknown as Record<string, unknown>)[key];
                  const conflict =
                    !!current &&
                    !!values[key] &&
                    String(current) !== values[key];
                  return (
                    <label key={key} className="block text-xs">
                      {label}
                      <span
                        className={`ml-2 text-[10px] ${conflict ? "text-amber-700" : "text-muted-foreground"}`}
                      >
                        {conflict
                          ? "Conflicts with existing record"
                          : e?.proposed[key]
                            ? "Detected — check carefully"
                            : values[key]
                              ? "Needs review"
                              : "Not detected"}
                      </span>
                      {key === "gender" ? (
                        <Select
                          label="Document gender"
                          value={values[key] || ""}
                          disabled={admin}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                        >
                          <option value="">Not provided</option>
                          <option value="M">Male / 男</option>
                          <option value="F">Female / 女</option>
                        </Select>
                      ) : (
                        <Input
                          type={key.includes("date") ? "date" : "text"}
                          value={values[key] || ""}
                          disabled={admin}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                        />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
            {!admin && (
              <>
                <label className="my-4 flex items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  I have checked these details against the uploaded document.
                </label>
                <Button
                  disabled={busy || !confirmed}
                  onClick={() => void submitDetails()}
                >
                  <Check size={15} />
                  Submit for review
                </Button>
              </>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </DialogContent>
        </Dialog>
      </Card>
    </Localized>
  );
}
