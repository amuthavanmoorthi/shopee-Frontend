import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Upload,
  CheckCircle2,
  ArrowLeft,
  Pencil,
  FileCheck2,
} from "lucide-react";
import { useRows } from "@/lib/data";
import type { Worker } from "@/lib/types";
import { notConnected } from "@/mocks/not-connected";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loading } from "@/components/feedback";

type Kind = "arc" | "permit";
type Extraction = {
  id: string;
  status: string;
  proposed: Record<string, unknown>;
  confirmed: Record<string, unknown> | null;
};
type Details = Record<string, string>;
const arcFields = [
  ["full_name", "English legal name"],
  ["chinese_name", "Chinese name (if available)"],
  ["gender", "Gender"],
  ["nationality", "Nationality"],
  ["arc_number", "ARC number"],
  ["expiry_date", "ARC expiry date"],
  ["date_of_birth", "Date of birth"],
];
const permitFields = [
  ["permit_number", "Work permit document number (if available)"],
  ["start_date", "Work permit start date (if available)"],
  ["expiry_date", "Work permit expiry date"],
  ["full_name", "Name printed on work permit (if available)"],
];
const contactFields = [
  ["city", "City"],
  ["taiwan_phone", "Phone number"],
  ["emergency_contact_name", "Emergency contact name"],
  ["emergency_contact_phone", "Emergency contact phone"],
];
function errorMessage(error: unknown, fallback: string) {
  return error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
    ? error.message
    : fallback;
}
const pdfArc = (worker: Worker) =>
  !!worker.arc_document && /\.pdf$/i.test(worker.arc_document);

export function EmployeeProfileSetup({
  worker,
  accountSecurity,
}: {
  worker: Worker;
  accountSecurity?: ReactNode;
}) {
  const settings = useRows("portal_settings");
  const cities = settings.data?.rows.find((s) => s.key === "registration")
    ?.value.cities;
  const [step, setStep] = useState(() =>
    !pdfArc(worker) ? 1 : !worker.work_permit_document ? 2 : 3,
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [scanWarnings, setScanWarnings] = useState<Partial<Record<Kind, string>>>(
      {},
    );
  const [arc, setArc] = useState<Details>({}),
    [permit, setPermit] = useState<Details>({});
  const [contacts, setContacts] = useState<Details>(() =>
    Object.fromEntries(
      contactFields.map(([key]) => [
        key,
        String((worker as unknown as Record<string, unknown>)[key] || ""),
      ]),
    ),
  );
  const [editing, setEditing] = useState(false),
    [verified, setVerified] = useState(false);
  const initialized = useRef<Record<string, string>>({}),
    dirty = useRef<Record<Kind, Set<string>>>({
      arc: new Set(),
      permit: new Set(),
    });
  const reviewedPaths = useRef<{ arc: string; permit: string } | null>(null);
  // Mock: no OCR extraction records exist without a backend.
  const noExtraction = {
    data: null as Extraction | null,
    isPending: false,
    dataUpdatedAt: 0,
  };
  const queries = [noExtraction, noExtraction];
  useEffect(() => {
    (["arc", "permit"] as Kind[]).forEach((kind, index) => {
      const q = queries[index];
      const path =
        (kind === "arc" ? worker.arc_document : worker.work_permit_document) ||
        "";
      const stamp = `${path}:${q.data?.id || "none"}:${q.dataUpdatedAt}`;
      if (initialized.current[kind] === stamp) return;
      initialized.current[kind] = stamp;
      const source = q.data?.confirmed || q.data?.proposed || {};
      const fields = kind === "arc" ? arcFields : permitFields;
      const values = Object.fromEntries(
        fields.map(([key]) => {
          const fallback =
            key === "expiry_date"
              ? kind === "arc"
                ? worker.arc_expiry_date
                : worker.work_permit_expiry_date
              : (worker as unknown as Record<string, unknown>)[key];
          return [
            key,
            typeof source[key] === "string"
              ? String(source[key])
              : String(
                  (kind === "arc"
                    ? worker.arc_review_status
                    : worker.permit_review_status) === "Approved"
                    ? fallback || ""
                    : "",
                ),
          ];
        }),
      );
      const update = kind === "arc" ? setArc : setPermit;
      update((prev) => ({
        ...values,
        ...Object.fromEntries(
          [...dirty.current[kind]].map((key) => [key, prev[key] || ""]),
        ),
      }));
    });
  }, [
    queries[0].dataUpdatedAt,
    queries[0].isPending,
    queries[1].dataUpdatedAt,
    queries[1].isPending,
    worker,
  ]);
  const loading = false;
  async function retryRead(_kind: Kind) {
    notConnected("Document reading (OCR)");
  }
  async function upload(kind: Kind, file?: File) {
    if (!file) return;
    setError("");
    setScanWarnings((prev) => ({ ...prev, [kind]: "" }));
    setError("Document upload is not connected yet (mock mode).");
  }
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setVerified(false);
    if (!pdfArc(worker) || !worker.work_permit_document) {
      setError("Upload your ARC PDF and work permit first.");
      return;
    }
    reviewedPaths.current = {
      arc: worker.arc_document!,
      permit: worker.work_permit_document!,
    };
    setStep(4);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function submit() {
    if (!verified) return;
    setBusy(true);
    setError("");
    try {
      const source = reviewedPaths.current;
      if (!source) throw new Error("Verify your profile before submitting.");
      throw new Error("Profile submission is not connected yet (mock mode).");
    } catch (e) {
      setError(errorMessage(e, "Profile was not submitted. Please try again."));
    } finally {
      setBusy(false);
    }
  }
  function identityFields(kind: Kind) {
    const values = kind === "arc" ? arc : permit;
    const update = kind === "arc" ? setArc : setPermit;
    return (kind === "arc" ? arcFields : permitFields).map(([key, label]) => {
      const required =
        kind === "arc" ? key !== "chinese_name" : key === "expiry_date";
      const editable = editing || !values[key];
      return (
        <label key={key} className="block text-sm">
          {label}
          {required && <span className="text-primary"> *</span>}
          {key === "gender" ? (
            <select
              className="mt-1 h-10 w-full rounded-lg border bg-background px-3"
              aria-label={label}
              value={values[key] || ""}
              required={required}
              disabled={!editable}
              onChange={(e) => {
                dirty.current[kind].add(key);
                update((prev) => ({ ...prev, [key]: e.target.value }));
              }}
            >
              <option value="">Select gender</option>
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
          ) : (
            <Input
              aria-label={label}
              type={key.includes("date") ? "date" : "text"}
              maxLength={300}
              value={values[key] || ""}
              readOnly={!editable}
              required={required}
              onChange={(e) => {
                dirty.current[kind].add(key);
                update((prev) => ({
                  ...prev,
                  [key]:
                    key === "arc_number"
                      ? e.target.value.toUpperCase()
                      : e.target.value,
                }));
              }}
            />
          )}
          {!values[key] && (
            <span className="mt-1 block text-xs text-amber-700 dark:text-amber-300">
              Not detected - enter the information from your document.
            </span>
          )}
        </label>
      );
    });
  }
  const message = error && (
    <p
      role="alert"
      className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
    >
      {error}
    </p>
  );
  if (step <= 2) {
    const kind: Kind = step === 1 ? "arc" : "permit";
    const path =
      kind === "arc" ? worker.arc_document : worker.work_permit_document;
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        {step === 2 && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setStep(1);
              setError("");
            }}
          >
            <ArrowLeft size={16} />
            Back to ARC
          </Button>
        )}
        <h1 className="text-2xl font-semibold">
          {step === 1 ? "Upload your ARC" : "Upload your work permit"}
        </h1>
        <div className={`grid gap-6 ${step === 1 ? "lg:grid-cols-2" : ""}`}>
          <Card className="flex flex-col justify-center gap-5 p-6">
            <FileCheck2 className="text-primary" size={36} />
            <h2 className="text-lg font-semibold">
              {step === 1 ? "Front and back in one PDF" : "Your work permit"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {step === 1
                ? "Scan both sides of your ARC and combine them into one PDF: front on page 1, back on page 2. Keep all corners visible and the text clear."
                : "Upload a clear work permit. We will read the details automatically before you review your profile."}
            </p>
            <label
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground ${busy ? "pointer-events-none opacity-60" : ""}`}
            >
              <Upload size={18} />
              {busy
                ? "Uploading and reading..."
                : step === 1
                  ? "Upload ARC PDF"
                  : "Upload work permit"}
              <input
                className="sr-only"
                type="file"
                aria-label={
                  step === 1 ? "Upload ARC PDF" : "Upload work permit"
                }
                accept={
                  step === 1
                    ? "application/pdf"
                    : "application/pdf,image/jpeg,image/png"
                }
                disabled={busy}
                onChange={(e) => {
                  void upload(kind, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {step === 1 ? "PDF only" : "JPG, PNG or PDF"} - up to 10 MB. Your
              documents are private.
            </p>
            {path && (step === 2 || pdfArc(worker)) && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setStep(step + 1);
                  setError("");
                }}
              >
                Continue with uploaded{" "}
                {kind === "arc" ? "ARC PDF" : "work permit"}
              </Button>
            )}
            {message}
            {busy && (
              <p role="status" className="text-sm">
                Please wait while we upload and read your document.
              </p>
            )}
          </Card>
          {step === 1 && (
            <Card className="space-y-4 p-5">
              <h2 className="font-semibold">ARC upload example</h2>
              <img
                src="/images/sample-arc.svg"
                alt="Fictional ARC photo example - sample, not valid identification"
                className="w-full rounded-lg border"
              />
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                <li>Scan the front of your ARC.</li>
                <li>Scan the back of the same ARC.</li>
                <li>Combine both pages into one PDF, then upload it.</li>
              </ol>
              <p className="text-xs text-muted-foreground">
                Use your own ARC. The image is a fictional sample.
              </p>
            </Card>
          )}
        </div>
      </div>
    );
  }
  if (step === 5)
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Card className="mx-auto max-w-3xl space-y-5 p-8 text-center">
          <CheckCircle2 className="mx-auto text-emerald-600" size={48} />
          <h1 className="text-2xl font-semibold">Profile submitted</h1>
          <p>
            Your details and documents have been sent for administrator review.
            Submission does not approve your documents.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setStep(3);
              setVerified(false);
            }}
          >
            Review or update profile
          </Button>
        </Card>
        {accountSecurity}
      </div>
    );
  if (step === 4)
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <h1 className="text-2xl font-semibold">
          Verify and submit your profile
        </h1>
        <Card className="space-y-6 p-6">
          {[
            ["Identity details", arcFields, arc],
            ["Work permit", permitFields, permit],
            ["Contact details", contactFields, contacts],
          ].map(([title, fields, values]) => (
            <section key={String(title)}>
              <h2 className="mb-3 font-semibold">{String(title)}</h2>
              <dl className="grid gap-4 sm:grid-cols-2">
                {(fields as string[][]).map(([key, label]) => (
                  <div key={key}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words" data-no-translate>
                      {(values as Details)[key] || "Not provided"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
              disabled={busy}
            />
            I checked my details against my ARC and work permit and confirm that
            they are correct.
          </label>
          {message}
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setStep(3);
                setVerified(false);
              }}
            >
              <ArrowLeft size={16} />
              Back to edit
            </Button>
            <Button disabled={!verified || busy} onClick={() => void submit()}>
              {busy ? "Submitting profile..." : "Submit profile"}
            </Button>
          </div>
        </Card>
      </div>
    );
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-2xl font-semibold">Complete your profile</h1>
      {loading ? (
        <Loading />
      ) : (
        <form onSubmit={review} className="space-y-5">
          <Card className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  Review detected identity details
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Check the auto-filled information. Correct anything the scan
                  missed or read incorrectly.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(!editing)}
              >
                <Pencil size={15} />
                {editing ? "Finish manual changes" : "Edit identity details"}
              </Button>
            </div>
            {Object.values(scanWarnings).some(Boolean) && (
              <p
                role="status"
                className="text-sm text-amber-700 dark:text-amber-300"
              >
                {Object.entries(scanWarnings)
                  .filter(([, message]) => message)
                  .map(
                    ([kind, message]) =>
                      `${kind === "arc" ? "ARC" : "Work permit"}: ${message}`,
                  )
                  .join(" ") ||
                  "Document reading is unavailable. Check and enter the details manually."}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {identityFields("arc")}
            </div>
            <h2 className="border-t pt-5 font-semibold">Work permit details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {identityFields("permit")}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void retryRead("arc")}
              >
                Read ARC again
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void retryRead("permit")}
              >
                Read work permit again
              </Button>
              <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                Replace ARC PDF
              </Button>
              <Button type="button" variant="ghost" onClick={() => setStep(2)}>
                Replace work permit
              </Button>
            </div>
          </Card>
          <Card className="space-y-4 p-6">
            <h2 className="text-lg font-semibold">Your contact details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {contactFields.map(([key, label]) => (
                <label key={key} className="text-sm">
                  {label}
                  <span className="text-primary"> *</span>
                  {key === "city" && Array.isArray(cities) ? (
                    <select
                      aria-label={label}
                      required
                      className="mt-1 h-10 w-full rounded-lg border bg-background px-3"
                      value={contacts[key] || ""}
                      onChange={(e) =>
                        setContacts((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select city</option>
                      {cities.map(String).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      aria-label={label}
                      required
                      type={key.includes("phone") ? "tel" : "text"}
                      maxLength={key.includes("phone") ? 32 : 160}
                      value={contacts[key] || ""}
                      onChange={(e) =>
                        setContacts((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                    />
                  )}
                </label>
              ))}
            </div>
          </Card>
          {message}
          <Button type="submit" disabled={busy}>
            {busy ? "Reading document..." : "Verify profile"}
          </Button>
        </form>
      )}
    </div>
  );
}
