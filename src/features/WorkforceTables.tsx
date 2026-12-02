import { useState } from "react";
import { DataTable, type TableColumn } from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RecordForm } from "@/components/forms";
import { Loading, ErrorState } from "@/components/feedback";
import { useRows, useSave } from "@/lib/data";
import type { Worker } from "@/lib/types";
import { PageHeading } from "./WorkerPages";
import { Status } from "@/components/Status";
import { resources } from "./schemas";
import { DocumentCard } from "./Documents";
import {
  EmployeeProfileDetails,
  EmployeeDocumentButton,
} from "./EmployeeProfileDetails";
import { daysRemaining, taiwanDate } from "@/lib/utils";
type DirectoryWorker = Worker & {
  registered_count: number;
  cancelled_count: number;
};
export function useDirectory() {
  const workers = useRows("workers", { size: 1000 });
  const bookings = useRows("bookings", { size: 1000 });
  return {
    data: workers.data?.rows.map((w) => ({
      ...w,
      registered_count:
        bookings.data?.rows.filter(
          (b) => b.worker_id === w.id && b.status !== "Cancelled",
        ).length ?? 0,
      cancelled_count: w.total_cancellations,
    })) as DirectoryWorker[] | undefined,
    isPending: workers.isPending,
    error: workers.error,
    refetch: workers.refetch,
  };
}
export function PeopleDirectory({
  employees = false,
}: {
  employees?: boolean;
}) {
  const result = useDirectory();
  const save = useSave("workers");
  const [editing, setEditing] = useState<DirectoryWorker | null>(null);
  const columns: TableColumn<DirectoryWorker>[] = employees
    ? [
        {
          key: "streak",
          label: "Verified streak",
          value: (w) => w.verified_streak,
        },
        { key: "name", label: "Name", value: (w) => w.full_name },
        { key: "arc", label: "ARC number", value: (w) => w.arc_number ?? "" },
        {
          key: "registered",
          label: "Shifts registered",
          value: (w) => w.registered_count,
        },
        {
          key: "cancelled",
          label: "Cancelled",
          value: (w) => w.total_cancellations,
        },
        {
          key: "worked",
          label: "Shifts worked",
          value: (w) => w.total_shifts_worked,
        },
      ]
    : [
        { key: "name", label: "Name", value: (w) => w.full_name },
        { key: "arc", label: "ARC number", value: (w) => w.arc_number ?? "" },
        {
          key: "permit",
          label: "Work permit",
          value: (w) => (w.work_permit_document ? "Uploaded" : "Not uploaded"),
        },
        {
          key: "dob",
          label: "Date of birth",
          value: (w) => w.date_of_birth ?? "",
        },
        {
          key: "arc_expiry",
          label: "ARC expiry",
          value: (w) => w.arc_expiry_date ?? "",
        },
        {
          key: "permit_expiry",
          label: "Work permit expiry",
          value: (w) => w.work_permit_expiry_date ?? "",
        },
        { key: "phone", label: "Phone number", value: (w) => w.taiwan_phone },
      ];
  columns.push(
    {
      key: "status",
      label: "Approval status",
      value: (w) => w.compliance_status,
      render: (w) => <Status value={w.compliance_status} />,
    },
    {
      key: "manage",
      label: "Profile",
      value: (w) => w.email,
      render: (w) => (
        <Button size="sm" variant="outline" onClick={() => setEditing(w)}>
          View / edit
        </Button>
      ),
    },
  );
  return (
    <>
      <PageHeading
        eyebrow="YOUR WORKFORCE"
        title={employees ? "Employees" : "Employee registrations"}
        description="Live worker registration profiles. New accounts appear here automatically; identity and contact changes use the same worker records."
      />
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : (
        <DataTable
          title={employees ? "Employees" : "Employee registrations"}
          rows={result.data ?? []}
          columns={columns}
          rowKey={(w) => w.id}
          exportName={employees ? "employees" : "employee-registrations"}
        />
      )}
      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogTitle className="mb-2 text-xl font-semibold">
            {editing?.full_name}
          </DialogTitle>
          <DialogDescription className="mb-5 text-sm text-muted-foreground">
            Update the worker profile used by both workspaces.
          </DialogDescription>
          {editing && (
            <RecordForm
              fields={resources.workers.fields}
              initial={editing as unknown as Record<string, unknown>}
              pending={save.isPending}
              onSubmit={async (values) => {
                await save.mutateAsync({ id: editing.id, values });
                setEditing(null);
                await result.refetch();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
function ExpiryCountdown({ date }: { date: string | null }) {
  const days = daysRemaining(date);
  if (days === null || !Number.isFinite(days))
    return <span className="text-muted-foreground">Not provided</span>;
  const label =
    days < 0
      ? `Expired ${Math.abs(days)} day${days === -1 ? "" : "s"} ago`
      : days === 0
        ? "Expires today"
        : `${days} day${days === 1 ? "" : "s"} left`;
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold ${days <= 0 ? "bg-destructive/10 text-destructive" : days <= 30 ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"}`}
    >
      {label}
    </span>
  );
}
export function DocumentsAdminPage() {
  const result = useDirectory();
  const [tab, setTab] = useState<"current" | "pending">("pending");
  const [selected, setSelected] = useState<DirectoryWorker | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const workerSave = useSave("workers");
  const current = (w: DirectoryWorker) =>
    ["Compliant", "Expiring_Soon", "Suspended"].includes(w.compliance_status);
  const all = result.data || [];
  const worker = all.find((w) => w.id === selected?.id) || selected;
  const canApprove =
    !!worker?.arc_document &&
    !!worker.work_permit_document &&
    !!worker.arc_number &&
    !!worker.arc_expiry_date &&
    !!worker.work_permit_expiry_date &&
    worker.arc_expiry_date >= taiwanDate() &&
    worker.work_permit_expiry_date >= taiwanDate() &&
    worker.compliance_status !== "Suspended";
  async function approve() {
    if (!worker || !canApprove) return;
    setBusy(true);
    setError("");
    try {
      await workerSave.mutateAsync({
        id: worker.id,
        values: {
          arc_review_status: "Approved",
          permit_review_status: "Approved",
          compliance_status: "Compliant",
        },
      });
      await result.refetch();
      setSelected(null);
      setTab("current");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      await result.refetch();
    } finally {
      setBusy(false);
    }
  }
  const columns: TableColumn<DirectoryWorker>[] = [
    {
      key: "name",
      label: "Name (Chinese / English)",
      value: (w) => [w.chinese_name, w.full_name].filter(Boolean).join(" "),
    },
    { key: "arc", label: "ARC number", value: (w) => w.arc_number || "" },
    { key: "dob", label: "Date of birth", value: (w) => w.date_of_birth || "" },
    {
      key: "arc_expiry",
      label: "ARC expiry",
      value: (w) => w.arc_expiry_date || "",
    },
    {
      key: "permit_expiry",
      label: "Work permit expiry",
      value: (w) => w.work_permit_expiry_date || "",
    },
    { key: "phone", label: "Phone", value: (w) => w.taiwan_phone },
    { key: "gender", label: "Gender", value: (w) => w.gender || "" },
    {
      key: "nationality",
      label: "Nationality",
      value: (w) => w.nationality || "",
    },
    { key: "email", label: "Email", value: (w) => w.email || "" },
    { key: "city", label: "City", value: (w) => w.city || "" },
    {
      key: "emergency_person",
      label: "Emergency contact person",
      value: (w) => w.emergency_contact_name || "",
    },
    {
      key: "emergency_phone",
      label: "Emergency contact phone",
      value: (w) => w.emergency_contact_phone || "",
    },
    {
      key: "status",
      label: "Approval status",
      value: (w) => w.compliance_status,
      render: (w) => <Status value={w.compliance_status} />,
    },
    {
      key: "documents",
      label: "Documents",
      value: (w) => w.arc_document || "",
      render: (w) => (
        <div className="flex gap-2">
          <EmployeeDocumentButton worker={w} kind="arc" />
          <EmployeeDocumentButton worker={w} kind="permit" />
        </div>
      ),
    },
    {
      key: "profile",
      label: "Profile",
      value: (w) => w.full_name,
      render: (w) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSelected(w);
            setError("");
          }}
        >
          View profile
        </Button>
      ),
    },
    {
      key: "arc_countdown",
      label: "ARC expiry countdown",
      value: (w) => daysRemaining(w.arc_expiry_date) ?? "",
      render: (w) => <ExpiryCountdown date={w.arc_expiry_date} />,
    },
    {
      key: "permit_countdown",
      label: "Work permit expiry countdown",
      value: (w) => daysRemaining(w.work_permit_expiry_date) ?? "",
      render: (w) => <ExpiryCountdown date={w.work_permit_expiry_date} />,
    },
  ];
  return (
    <>
      <PageHeading
        title="Employee Profiles"
        description="View employee details, open identity documents and approve new employee profiles."
      />
      <div
        className="mb-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Employee profile lists"
      >
        <Button
          aria-pressed={tab === "current"}
          variant={tab === "current" ? "default" : "outline"}
          onClick={() => setTab("current")}
        >
          Current employees ({all.filter(current).length})
        </Button>
        <Button
          aria-pressed={tab === "pending"}
          variant={tab === "pending" ? "default" : "outline"}
          onClick={() => setTab("pending")}
        >
          Awaiting approval ({all.filter((w) => !current(w)).length})
        </Button>
      </div>
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : (
        <DataTable
          title={
            tab === "current"
              ? "Current employees"
              : "New employees awaiting approval"
          }
          columns={columns}
          rows={all.filter((w) =>
            tab === "current" ? current(w) : !current(w),
          )}
          rowKey={(w) => w.id}
        />
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open && !busy) setSelected(null);
        }}
      >
        <DialogContent className="max-w-5xl">
          <DialogTitle className="text-xl font-semibold">
            Employee profile
          </DialogTitle>
          <DialogDescription>
            Review the employee's submitted details and documents before
            approval.
          </DialogDescription>
          {worker && (
            <>
              <EmployeeProfileDetails worker={worker} />
              <div className="my-5 grid gap-4 md:grid-cols-2">
                <DocumentCard worker={worker} kind="arc" admin />
                <DocumentCard worker={worker} kind="permit" admin />
              </div>
              {error && (
                <p role="alert" className="mb-4 text-sm text-destructive">
                  {error}
                </p>
              )}
              {!canApprove && !current(worker) && (
                <p className="mb-4 text-sm text-muted-foreground">
                  Approval requires an ARC number, both uploaded documents and
                  current expiry dates. Suspended accounts cannot be approved
                  here.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => setSelected(null)}
                >
                  Close profile
                </Button>
                {!current(worker) && (
                  <Button
                    disabled={busy || !canApprove}
                    onClick={() => void approve()}
                  >
                    {busy ? "Approving..." : "Approve employee"}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
export function OperationsOverview() {
  const preview = useRows("shifts", { size: 1000 });
  const shifts = preview.data?.rows ?? [];
  const pending = preview.isPending;
  const error = preview.error;
  const grouped = new Map<
    string,
    {
      warehouse: string;
      date: string;
      registered: number;
    }
  >();
  for (const s of shifts) {
    const key = `${s.shift_date}:${s.warehouse_name}`;
    const row = grouped.get(key) ?? {
      warehouse: s.warehouse_name,
      date: s.shift_date,
      registered: 0,
    };
    row.registered += s.reserved_count;
    grouped.set(key, row);
  }
  const columns: TableColumn<NonNullable<ReturnType<typeof grouped.get>>>[] = [
    { key: "warehouse", label: "Warehouse", value: (r) => r.warehouse },
    { key: "date", label: "Date", value: (r) => r.date },
    {
      key: "registered",
      label: "People registered",
      value: (r) => r.registered,
    },
  ];
  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="Registration overview"
        description="People registered by warehouse and date."
      />
      {pending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} retry={preview.refetch} />
      ) : (
        <DataTable
          title="Warehouse registrations"
          rows={[...grouped.values()].sort(
            (a, b) =>
              b.date.localeCompare(a.date) ||
              a.warehouse.localeCompare(b.warehouse),
          )}
          columns={columns}
          rowKey={(r) => `${r.date}:${r.warehouse}`}
          exportName="warehouse-registrations"
        />
      )}
    </>
  );
}
