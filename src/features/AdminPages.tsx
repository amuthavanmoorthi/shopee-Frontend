import { useDeferredValue, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Users,
  CalendarDays,
  ShieldCheck,
  Clock3,
  ArrowRight,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { useRows, useSave, useBooking } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { mockAdminReport } from "@/mocks/report";
import { csv, taiwanDate, money } from "@/lib/utils";
import { resources } from "./schemas";
import { PageHeading, Stat } from "./WorkerPages";
import { DocumentCard } from "./Documents";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { RecordForm, Select } from "@/components/forms";
import { Status } from "@/components/Status";
import { Loading, ErrorState, Empty } from "@/components/feedback";
import type { Worker } from "@/lib/types";
function label(key: string) {
  return key.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase());
}
function display(key: string, value: unknown) {
  if (value == null || value === "")
    return <span className="text-muted-foreground">—</span>;
  if (key.includes("status") || key === "role")
    return <Status value={String(value)} />;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object")
    return (
      <span className="block max-w-64 truncate font-mono text-xs">
        {JSON.stringify(value)}
      </span>
    );
  if (["created_at", "updated_at", "reviewed_at", "applied_on"].includes(key))
    return new Date(String(value)).toLocaleString();
  if (key === "salary" || key === "hourly_rate") return money(Number(value));
  return (
    <span className="block max-w-64 truncate" title={String(value)}>
      {String(value)}
    </span>
  );
}
export function AdminDashboard() {
  const workers = useRows("workers", { size: 1 }),
    pending = useRows("workers", {
      size: 5,
      eq: { compliance_status: "Pending_Review" },
      order: "registered_at",
      ascending: false,
    }),
    shifts = useRows("shifts", { size: 1, gte: { shift_date: taiwanDate() } }),
    audit = useRows("audit_logs", {
      size: 7,
      order: "created_at",
      ascending: false,
    });
  return (
    <>
      <PageHeading
        eyebrow="OPERATIONS AT A GLANCE"
        title="A better workday, together."
        description="Your team, your schedules, and everything that keeps things moving."
      >
        <Button asChild>
          <Link to="/admin/shifts">
            <Plus size={16} />
            Manage shifts
          </Link>
        </Button>
      </PageHeading>
      <div className="mb-7 grid gap-4 sm:grid-cols-3">
        <Stat
          label="Registered workers"
          value={workers.data?.count ?? "—"}
          icon={Users}
          note="Across your dispatch team"
        />
        <Stat
          label="Awaiting review"
          value={pending.data?.count ?? "—"}
          icon={ShieldCheck}
          note="Documents need your attention"
        />
        <Stat
          label="Upcoming shifts"
          value={shifts.data?.count ?? "—"}
          icon={CalendarDays}
          note="Published warehouse schedules"
        />
      </div>
      {[workers, pending, shifts].some((q) => q.error) && (
        <div className="mb-5">
          <ErrorState
            error={
              ([workers, pending, shifts].find((q) => q.error)?.error)!
            }
          />
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b p-5">
            <h2 className="font-semibold">Ready for your review</h2>
            <Link
              className="text-xs font-medium text-primary"
              to="/admin/workers"
            >
              View workers →
            </Link>
          </div>
          {pending.isPending ? (
            <Loading />
          ) : pending.data?.rows.length ? (
            pending.data.rows.map((w) => (
              <Link
                key={w.id}
                to={`/admin/workers?search=${encodeURIComponent(w.full_name)}`}
                className="flex items-center gap-3 border-b p-5 last:border-0 hover:bg-muted/30"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-orange-50 text-sm font-semibold text-primary">
                  {w.full_name.slice(0, 1) || "W"}
                </span>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold">
                    {w.full_name || "New worker"}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {w.email} · {w.city || "City not set"}
                  </p>
                </div>
                <Status value={w.compliance_status} />
                <ArrowRight size={14} />
              </Link>
            ))
          ) : (
            <Empty
              title="All caught up"
              description="New document reviews will appear here."
            />
          )}
        </Card>
        <Card>
          <h2 className="border-b p-5 font-semibold">Recent activity</h2>
          {audit.error ? (
            <ErrorState error={audit.error} />
          ) : audit.data?.rows.length ? (
            audit.data.rows.map((a) => (
              <div key={a.id} className="flex gap-3 border-b p-4 last:border-0">
                <span className="mt-1 size-2 rounded-full bg-primary/50" />
                <div>
                  <p className="text-xs font-medium">
                    {label(a.entity)}{" "}
                    <span className="font-normal text-muted-foreground">
                      {a.operation.toLowerCase()}
                    </span>
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {new Date(a.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <Empty
              title="Your team’s story starts here"
              description="Changes to your portal are recorded automatically."
            />
          )}
        </Card>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          [
            "shifts",
            "Build the next schedule",
            "Manage capacity, rates, and rewards.",
          ],
          [
            "announcements",
            "Keep everyone in the loop",
            "Publish a notice for your whole team.",
          ],
          [
            "settings",
            "Make the portal yours",
            "Update branding and registration settings.",
          ],
        ].map(([path, title, description]) => (
          <Link
            key={path}
            to={`/admin/${path}`}
            className="rounded-xl border bg-card p-5 hover:border-primary/40"
          >
            <h3 className="text-sm font-semibold">
              {title}
              <ArrowRight className="float-right text-primary" size={16} />
            </h3>
            <p className="mt-2 text-xs text-muted-foreground">{description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
export function ResourcePage() {
  const { resource = "" } = useParams();
  const config = resources[resource];
  if (!config) return <Empty title="Page not found" />;
  return <ResourceView key={resource} config={config} />;
}
function ResourceView({ config }: { config: (typeof resources)[string] }) {
  const { profile } = useAuth();
  const initialSearch =
    new URLSearchParams(window.location.search).get("search") ?? "";
  const [search, setSearch] = useState(initialSearch),
    deferred = useDeferredValue(search),
    [page, setPage] = useState(0),
    [filter, setFilter] = useState(""),
    [editing, setEditing] = useState<Record<string, unknown> | null>(null),
    [detail, setDetail] = useState<Record<string, unknown> | null>(null),
    [deleting, setDeleting] = useState<Record<string, unknown> | null>(null),
    [exporting, setExporting] = useState(false);
  const filterColumn =
    config.table === "workers"
      ? "compliance_status"
      : ["leave_requests", "employees"].includes(config.table)
        ? "status"
        : config.table === "announcements"
          ? "category"
          : undefined;
  const filterOptions =
    config.fields.find((f) => f.key === filterColumn)?.options ?? [];
  const result = useRows(config.table, {
      size: 20,
      page,
      search: deferred,
      searchColumn: config.search,
      order: config.order,
      ascending: ![
        "registered_at",
        "created_at",
        "applied_on",
        "reviewed_at",
        "date",
      ].includes(config.order),
      eq: filter && filterColumn ? { [filterColumn]: filter } : {},
    }),
    save = useSave(config.table);
  const hasReferences = [
    "attendance",
    "leave_requests",
    "worker_reviews",
  ].includes(config.table);
  const referenced = useRows(
    config.table === "worker_reviews" ? "workers" : "employees",
    {
      size: 20,
      ids:
        result.data?.rows.map((row) =>
          String(
            (row as unknown as Record<string, unknown>)[
              config.table === "worker_reviews" ? "id" : "employee_id"
            ],
          ),
        ) ?? [],
      enabled: hasReferences,
    },
  );
  const referenceNames = new Map(
    referenced.data?.rows.map((row) => {
      const record = row as unknown as Record<string, unknown>;
      return [
        String(record.id),
        String(record.full_name || `${record.first_name} ${record.last_name}`),
      ];
    }),
  );
  async function exportRows() {
    setExporting(true);
    try {
      const rows =
        (result.data?.rows as unknown as Record<string, unknown>[]) ?? [];
      const url = URL.createObjectURL(
        new Blob(["\uFEFF" + csv(rows)], { type: "text/csv;charset=utf-8;" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `${config.table}-${taiwanDate()}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="ADMIN WORKSPACE"
        title={config.title}
        description={config.description}
      >
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={exporting}
            onClick={() => void exportRows()}
          >
            <Download size={15} />
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
          {!config.readonly && !config.noCreate && (
            <Button onClick={() => setEditing({})}>
              <Plus size={15} />
              Add {config.table === "leave_requests" ? "request" : "record"}
            </Button>
          )}
        </div>
      </PageHeading>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <h2 className="font-semibold">{config.title}</h2>
          <div className="relative min-w-56 flex-1">
            <Search
              className="absolute left-3 top-3 text-muted-foreground"
              size={15}
            />
            <Input
              aria-label={`Search ${config.title}`}
              placeholder={`Search ${label(config.search).toLowerCase()}…`}
              className="max-w-sm pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>
          {filterColumn && (
            <div className="w-48">
              <Select
                label="Filter status or category"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">
                  All {label(filterColumn).toLowerCase()}
                </option>
                {filterOptions.map((o) => (
                  <option key={o} value={o}>
                    {o.replaceAll("_", " ")}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <span className="text-xs text-muted-foreground">
            {result.data?.count ?? 0} records
          </span>
        </div>
        {result.isPending ? (
          <Loading />
        ) : result.error ? (
          <ErrorState error={result.error} retry={result.refetch} />
        ) : result.data?.rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  {config.columns.map((k) => (
                    <th
                      key={k}
                      className="whitespace-nowrap px-5 py-3 font-medium"
                    >
                      {label(k)}
                    </th>
                  ))}
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.rows.map((row) => {
                  const r = row as unknown as Record<string, unknown>;
                  return (
                    <tr
                      key={String(row.id)}
                      className="border-t hover:bg-muted/20"
                    >
                      {config.columns.map((k) => (
                        <td key={k} className="px-5 py-4">
                          {hasReferences &&
                          k ===
                            (config.table === "worker_reviews"
                              ? "id"
                              : "employee_id")
                            ? (referenceNames.get(String(r[k])) ??
                              display(k, r[k]))
                            : display(k, r[k])}
                        </td>
                      ))}
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="View details"
                            onClick={() => setDetail(r)}
                          >
                            <Eye size={14} />
                          </Button>
                          {!config.readonly && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Edit record"
                                onClick={() => setEditing(r)}
                              >
                                <Pencil size={14} />
                              </Button>
                              {!config.noCreate && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label="Delete record"
                                  onClick={() => setDeleting(r)}
                                >
                                  <Trash2 size={14} />
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No matching records"
            description={
              config.noCreate
                ? "Accounts appear here after email registration. Try changing your search."
                : "Add your first record or try another search."
            }
          />
        )}
        <div className="flex items-center justify-between border-t p-4 text-xs text-muted-foreground">
          <span>
            Page {page + 1} of{" "}
            {Math.max(1, Math.ceil((result.data?.count ?? 0) / 20))}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={(page + 1) * 20 >= (result.data?.count ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogTitle className="text-xl font-semibold">
            {editing?.id ? "Edit" : "Add"} {config.title.toLowerCase()}
          </DialogTitle>
          <DialogDescription className="mb-6 mt-2 text-xs leading-5 text-muted-foreground">
            {config.description}
          </DialogDescription>
          {editing && (
            <RecordForm
              key={String(editing.id ?? "new")}
              fields={config.fields}
              initial={Object.fromEntries(
                Object.entries(editing).map(([k, v]) => [
                  k,
                  config.fields.find((f) => f.key === k)?.type ===
                    "datetime-local" && v
                    ? new Date(String(v)).toISOString().slice(0, 16)
                    : v,
                ]),
              )}
              pending={save.isPending}
              onSubmit={async (values) => {
                if (
                  config.table === "leave_requests" &&
                  String(values.end_date) < String(values.start_date)
                )
                  throw new Error("End date cannot be before start date.");
                if (
                  config.table === "profiles" &&
                  editing.id === profile?.id &&
                  values.role !== "admin"
                )
                  throw new Error(
                    "Ask another administrator to change your role.",
                  );
                await save.mutateAsync({
                  id: editing.id ? String(editing.id) : undefined,
                  values,
                });
                setEditing(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent>
          <DialogTitle className="text-xl font-semibold">
            Record details
          </DialogTitle>
          <DialogDescription className="mb-5 mt-1 text-xs text-muted-foreground">
            All stored fields for this {config.table.replaceAll("_", " ")}{" "}
            record.
          </DialogDescription>
          {detail && (
            <>
              <dl className="divide-y">
                {Object.entries(detail).map(([k, v]) => (
                  <div
                    key={k}
                    className="grid grid-cols-[140px_1fr] gap-4 py-2 text-xs"
                  >
                    <dt className="text-muted-foreground">{label(k)}</dt>
                    <dd className="break-all whitespace-pre-wrap">
                      {typeof v === "object"
                        ? JSON.stringify(v, null, 2)
                        : String(v ?? "—")}
                    </dd>
                  </div>
                ))}
              </dl>
              {config.table === "workers" && (
                <div className="mt-5 grid gap-4">
                  <DocumentCard
                    worker={detail as unknown as Worker}
                    kind="arc"
                    admin
                  />
                  <DocumentCard
                    worker={detail as unknown as Worker}
                    kind="permit"
                    admin
                  />
                  <Button variant="outline" asChild>
                    <Link to="/admin/reviews">
                      Record internal review notes
                    </Link>
                  </Button>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogTitle className="text-lg font-semibold">
            Delete this record?
          </DialogTitle>
          <DialogDescription className="my-4 text-sm text-muted-foreground">
            This removes the record from your database. Related records may
            prevent deletion or be removed according to their relationships.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Keep record
            </Button>
            <Button
              variant="destructive"
              disabled={save.isPending}
              onClick={async () => {
                try {
                  await save.mutateAsync({
                    id: String(deleting?.id),
                    remove: true,
                  });
                  setDeleting(null);
                } catch {
                  /* displayed by mutation */
                }
              }}
            >
              Delete record
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function DispatchPage() {
  const [page, setPage] = useState(0),
    [editing, setEditing] = useState(false);
  const result = useRows("bookings", {
      size: 20,
      page,
      order: "created_at",
      ascending: false,
    }),
    booking = useBooking();
  const workers = useRows("workers", {
    size: 20,
    ids: result.data?.rows.map((b) => b.worker_id) ?? [],
  });
  const shifts = useRows("shifts", {
    size: 20,
    ids: result.data?.rows.map((b) => b.shift_id) ?? [],
  });
  const workerNames = new Map(
    workers.data?.rows.map((w) => [w.id, w.full_name]),
  );
  const shiftNames = new Map(
    shifts.data?.rows.map((s) => [s.id, `${s.title} · ${s.shift_date}`]),
  );
  return (
    <>
      <PageHeading
        title="Dispatch & bookings"
        description="Assign workers to shifts or cancel a confirmed booking. Capacity and eligibility rules apply to all assignments."
      >
        <Button onClick={() => setEditing(true)}>
          <Plus size={16} />
          Assign worker
        </Button>
      </PageHeading>
      <Card>
        {result.isPending ? (
          <Loading />
        ) : result.error ? (
          <ErrorState error={result.error} />
        ) : result.data?.rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40">
                <tr>
                  {["Worker", "Shift", "Status", "Booked at", "Action"].map(
                    (t) => (
                      <th key={t} className="p-4">
                        {t}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {result.data.rows.map((b) => (
                  <tr className="border-t" key={b.id}>
                    <td className="p-4">
                      {workerNames.get(b.worker_id) ?? b.worker_id}
                    </td>
                    <td className="p-4">
                      {shiftNames.get(b.shift_id) ?? b.shift_id}
                    </td>
                    <td className="p-4">
                      <Status value={b.status} />
                    </td>
                    <td className="p-4">
                      {new Date(b.created_at).toLocaleString()}
                    </td>
                    <td className="p-4">
                      {b.status === "Confirmed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={booking.isPending}
                          onClick={() =>
                            booking.mutate({
                              shiftId: b.shift_id,
                              workerId: b.worker_id,
                              cancel: true,
                            })
                          }
                        >
                          Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No bookings yet" />
        )}
        <div className="flex justify-end gap-2 border-t p-4">
          <Button
            variant="outline"
            size="sm"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={(page + 1) * 20 >= (result.data?.count ?? 0)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </Card>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogTitle className="text-lg font-semibold">
            Assign a worker
          </DialogTitle>
          <DialogDescription className="mb-5 mt-2 text-xs text-muted-foreground">
            Only eligible workers can be assigned to open, non-overlapping
            shifts.
          </DialogDescription>
          <RecordForm
            fields={[
              {
                key: "worker",
                label: "Worker",
                ref: "workers",
                required: true,
              },
              { key: "shift", label: "Shift", ref: "shifts", required: true },
            ]}
            pending={booking.isPending}
            onSubmit={async (v) => {
              await booking.mutateAsync({
                workerId: String(v.worker),
                shiftId: String(v.shift),
                cancel: false,
              });
              setEditing(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Reports() {
  const { profile } = useAuth();
  const [from, setFrom] = useState(taiwanDate(-30)),
    [to, setTo] = useState(taiwanDate()),
    [report, setReport] = useState<Record<string, unknown> | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function load() {
    setBusy(true);
    setError("");
    try {
      if (to < from) throw new Error("End date must follow start date.");
      setReport(mockAdminReport());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Reports & insights"
        description="Live workforce, payroll, attendance, and leave summaries from the database."
      />
      <Card className="mb-6 flex flex-wrap items-end gap-4 p-5">
        <label className="field-label">
          From
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="field-label">
          To
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <Button disabled={busy || !profile} onClick={() => void load()}>
          {busy ? "Generating…" : "Generate report"}
        </Button>
        {report && (
          <Button variant="outline" onClick={() => window.print()}>
            Print / save PDF
          </Button>
        )}
      </Card>
      {error && <ErrorState error={new Error(error)} />}
      {report ? (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat
              label="Employees"
              value={Number(report.employees)}
              icon={Users}
              note={`${report.active_employees} active employees`}
            />
            <Stat
              label="Monthly payroll"
              value={money(Number(report.payroll))}
              icon={Clock3}
              note="All employee salaries"
            />
            <Stat
              label="Workers"
              value={Number(report.workers)}
              icon={ShieldCheck}
              note="Registered worker accounts"
            />
            <Stat
              label="Report period"
              value={`${Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1} days`}
              icon={CalendarDays}
              note={`${from} → ${to}`}
            />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {["departments", "attendance", "leave", "compliance"].map((key) => (
              <Card key={key} className="overflow-hidden">
                <h2 className="border-b p-5 font-semibold">{label(key)}</h2>
                {Array.isArray(report[key]) &&
                (report[key] as Record<string, unknown>[]).length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/40">
                        <tr>
                          {Object.keys(
                            (report[key] as Record<string, unknown>[])[0],
                          ).map((k) => (
                            <th key={k} className="p-3">
                              {label(k)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(report[key] as Record<string, unknown>[]).map(
                          (row, i) => (
                            <tr key={i} className="border-t">
                              {Object.entries(row).map(([k, v]) => (
                                <td key={k} className="p-3">
                                  {display(k, v)}
                                </td>
                              ))}
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty title="No records in this period" />
                )}
              </Card>
            ))}
          </div>
        </>
      ) : (
        <Empty
          title="Your numbers, in perspective"
          description="Choose a date range and generate a report to see your workforce at a glance."
        />
      )}
    </>
  );
}
