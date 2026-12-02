import { useMockAttendanceReports } from "@/lib/data";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload, Save, FileSpreadsheet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/forms";
import { DataTable } from "@/components/DataTable";
import { ErrorState, Loading } from "@/components/feedback";
import { useAuth } from "@/lib/auth";
import { useRegisteredShiftWorkers } from "@/lib/use-registered-shift-workers";
import {
  attendanceEntries,
  reconcileAttendance,
  suggestAttendanceColumns,
  type AttendanceEntry,
  type AttendanceReport,
} from "@/lib/attendance-reconciliation";
import type { Shift } from "@/lib/types";

type WorkbookSheet = { sheet: string; data: unknown[][] };
type UploadDraft = {
  scopeKey: string;
  name: string;
  sheets: WorkbookSheet[];
  sheet: number;
  header: number;
  arc: number;
  nameColumn: number;
};
function columnName(index: number) {
  let name = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26))
    name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  return name;
}

export function AttendanceComparisonPanel({
  date,
  shifts,
}: {
  date: string;
  shifts: Shift[];
}) {
  const { profile } = useAuth(),
    client = useQueryClient();
  const [warehouse, setWarehouse] = useState(""),
    [shiftId, setShiftId] = useState("");
  const [uploadDraft, setUpload] = useState<UploadDraft | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { reports: sampleReports, saveReport } = useMockAttendanceReports();
  const fileInput = useRef<HTMLInputElement>(null),
    ticket = useRef(0);
  const scopeKey = `${date}:${warehouse}:${shiftId}`;
  const upload = uploadDraft?.scopeKey === scopeKey ? uploadDraft : null;
  const warehouses = [
    ...new Map(
      shifts.map((s) => [s.warehouse_id || s.warehouse_name, s.warehouse_name]),
    ).entries(),
  ];
  const warehouseShifts = shifts.filter(
    (s) => !warehouse || (s.warehouse_id || s.warehouse_name) === warehouse,
  );
  const scoped = warehouseShifts.filter((s) => !shiftId || s.id === shiftId);
  const roster = useRegisteredShiftWorkers(scoped, scopeKey);
  useEffect(() => {
    ticket.current++;
    setUpload(null);
    setBusy(false);
    setError("");
    return () => {
      ticket.current++;
    };
  }, [scopeKey]);
  const saved = [...sampleReports]
    .reverse()
    .find(
      (r) =>
        r.work_date === date &&
        r.warehouse_key === warehouse &&
        r.shift_id === (shiftId || null),
    );
  const selectedSheet = upload?.sheets[upload.sheet];
  const parsed = useMemo(() => {
    if (!upload || !selectedSheet || upload.arc < 0)
      return { entries: null, error: "" };
    try {
      const entries = attendanceEntries(
        selectedSheet.data,
        upload.header,
        upload.arc,
        upload.nameColumn,
      );
      return {
        entries,
        error: entries.length
          ? ""
          : "No attendance rows found below the selected header.",
      };
    } catch (e) {
      return { entries: null, error: (e as Error).message };
    }
  }, [upload, selectedSheet]);
  const entries = upload ? parsed.entries : saved?.entries || null;
  const comparison = useMemo(
    () => reconcileAttendance(roster.data || [], entries),
    [roster.data, entries],
  );
  const columns = selectedSheet
    ? Array.from(
        {
          length: Math.min(
            200,
            Math.max(
              0,
              ...selectedSheet.data
                .slice(0, Math.max(upload!.header + 21, 20))
                .map((r) => r.length),
            ),
          ),
        },
        (_, index) => ({
          index,
          label: `${columnName(index)} · ${upload!.header >= 0 ? String(selectedSheet.data[upload!.header]?.[index] ?? "No heading").slice(0, 70) : "Column " + columnName(index)}`,
        }),
      )
    : [];
  async function readFile(file: File) {
    const attempt = ++ticket.current;
    setError("");
    setBusy(true);
    try {
      if (!/\.xlsx$/i.test(file.name))
        throw new Error("Choose an Excel .xlsx workbook.");
      if (file.size > 5 * 1024 * 1024)
        throw new Error("Choose a workbook no larger than 5 MB.");
      const { default: readExcel } = await import("read-excel-file/browser");
      const sheets = await readExcel(file);
      if (!sheets.length || sheets.length > 20)
        throw new Error("Choose a workbook containing 1 to 20 worksheets.");
      const suggestion = suggestAttendanceColumns(sheets[0].data);
      if (attempt === ticket.current)
        setUpload({
          scopeKey,
          name: file.name,
          sheets,
          sheet: 0,
          header: suggestion.header,
          arc: suggestion.arc,
          nameColumn: suggestion.name,
        });
    } catch (e) {
      if (attempt === ticket.current)
        setError(
          e instanceof Error ? e.message : "Unable to read the workbook.",
        );
    } finally {
      if (attempt === ticket.current) setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  const save = useMutation({
    mutationFn: async () => {
      if (!upload || !parsed.entries?.length)
        throw new Error(
          "Select the ARC column and review the comparison first.",
        );
      return {
        id: crypto.randomUUID(),
        work_date: date,
        warehouse_key: warehouse,
        shift_id: shiftId || null,
        file_name: upload.name,
        sheet_name: upload.sheets[upload.sheet].sheet,
        entries: parsed.entries,
        created_at: new Date().toISOString(),
      } satisfies AttendanceReport;
    },
    onSuccess: (report) => {
      saveReport(report);
      void client.invalidateQueries({
        queryKey: [profile?.id, "attendance-performance"],
      });
      setUpload(null);
      setError("");
    },
    onError: (e) => setError(`Comparison was not saved: ${e.message}`),
  });
  return (
    <div
      id="attendance-date-details"
      className="space-y-4 scroll-mt-20"
      aria-label="Attendance comparison"
    >
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg">Registered workers · {date}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Confirmed and completed bookings for this work date. Cancelled
              bookings are excluded.
            </p>
          </div>
          <Button
            disabled={!scoped.length || busy || save.isPending}
            onClick={() => fileInput.current?.click()}
          >
            <Upload size={16} />
            {busy ? "Reading workbook…" : "Upload attendance list"}
          </Button>
        </div>
        <input
          ref={fileInput}
          className="sr-only"
          type="file"
          aria-label="Upload attendance workbook"
          accept=".xlsx"
          disabled={busy || save.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void readFile(file);
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs">
            Report warehouse scope
            <Select
              label="Reconciliation warehouse"
              disabled={save.isPending}
              value={warehouse}
              onChange={(e) => {
                setWarehouse(e.target.value);
                setShiftId("");
              }}
            >
              <option value="">All warehouses</option>
              {warehouses.map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs">
            Report shift scope
            <Select
              label="Reconciliation shift"
              disabled={save.isPending}
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
            >
              <option value="">All shifts</option>
              {warehouseShifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.warehouse_name} · {s.start_time.slice(0, 5)}–
                  {s.end_time.slice(0, 5)}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Upload a list of actual attendees for {date} and the selected scope.
          Excel .xlsx, up to 5 MB and 20,000 rows per worksheet. Matching uses
          ARC only; names are not used to guess identity.
        </p>
        {!scoped.length && (
          <p className="text-sm text-muted-foreground">
            No published shifts for this date and scope.
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {upload && (
          <fieldset
            disabled={save.isPending || busy}
            className="space-y-3 rounded-xl border p-4"
          >
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <FileSpreadsheet size={18} />
              {upload.name}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <label className="text-xs">
                Worksheet
                <Select
                  label="Attendance worksheet"
                  value={upload.sheet}
                  onChange={(e) => {
                    const sheet = Number(e.target.value),
                      suggestion = suggestAttendanceColumns(
                        upload.sheets[sheet].data,
                      );
                    setUpload({
                      ...upload,
                      sheet,
                      header: suggestion.header,
                      arc: suggestion.arc,
                      nameColumn: suggestion.name,
                    });
                  }}
                >
                  {upload.sheets.map((sheet, index) => (
                    <option key={index} value={index}>
                      {sheet.sheet}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-xs">
                Header row (0 = no header)
                <Input
                  aria-label="Attendance header row"
                  type="number"
                  min="0"
                  max={Math.min(selectedSheet?.data.length || 0, 20)}
                  value={upload.header + 1}
                  onChange={(e) =>
                    setUpload({
                      ...upload,
                      header: Math.max(-1, Number(e.target.value) - 1),
                    })
                  }
                />
              </label>
              <label className="text-xs">
                ARC number column
                <Select
                  label="Attendance ARC column"
                  value={upload.arc}
                  onChange={(e) =>
                    setUpload({ ...upload, arc: Number(e.target.value) })
                  }
                >
                  <option value="-1">Choose ARC column</option>
                  {columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-xs">
                Name column (optional)
                <Select
                  label="Attendance name column"
                  value={upload.nameColumn}
                  onChange={(e) =>
                    setUpload({ ...upload, nameColumn: Number(e.target.value) })
                  }
                >
                  <option value="-1">Not provided</option>
                  {columns.map((c) => (
                    <option key={c.index} value={c.index}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Comparison updates automatically when the worksheet or columns
              change. Review the date, scope and ARC mapping before saving.
            </p>
            {upload.arc < 0 && (
              <p className="text-sm">
                Select the column containing ARC numbers to compare.
              </p>
            )}
            {parsed.error && (
              <p role="alert" className="text-sm text-destructive">
                {parsed.error}
              </p>
            )}
            <Button
              disabled={
                !parsed.entries?.length ||
                !!parsed.error ||
                roster.isPending ||
                !!roster.error ||
                busy ||
                save.isPending
              }
              onClick={() => save.mutate()}
            >
              <Save size={15} />
              {save.isPending ? "Saving comparison…" : "Save comparison"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Only ARC, optional name and source row are saved; the original
              workbook stays on this device. Saving adds a report revision.
            </p>
          </fieldset>
        )}
        {!upload && saved && (
          <p role="status" className="text-xs text-muted-foreground">
            Saved report: {saved.file_name} · {saved.sheet_name} ·{" "}
            {new Date(saved.created_at).toLocaleString("en", {
              timeZone: "Asia/Taipei",
            })}
          </p>
        )}
      </Card>
      {entries !== null && !roster.isPending && !roster.error && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Attended", comparison.attended],
              ["Not found in report", comparison.notFound],
              ["Needs review", comparison.needsReview],
              ["Unregistered attendees", comparison.unregistered],
            ].map(([label, value]) => (
              <Card key={label} className="p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}</p>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Not found does not confirm absence: the report may be incomplete.
            Duplicate or invalid ARCs need review. This comparison does not
            change bookings or Capacity Utilization. Save the comparison to
            update verified attendance counts in the leaderboard and employee
            overview after the shift ends. Unregistered attendees have no active
            registration in the selected scope.
          </p>
        </>
      )}
      {roster.error ? (
        <ErrorState error={roster.error} retry={roster.refetch} />
      ) : roster.isPending ? (
        <Loading />
      ) : (
        <DataTable
          title={`Registrations for ${date}`}
          rows={comparison.registered}
          rowKey={(r) => r.bookingId}
          empty="No confirmed or completed registrations in this scope."
          exportName={`attendance-comparison-${date}`}
          columns={[
            { key: "name", label: "Name", value: (r) => r.name },
            {
              key: "arc",
              label: "ARC number",
              value: (r) => r.arc || "Missing",
            },
            { key: "warehouse", label: "Warehouse", value: (r) => r.warehouse },
            { key: "shift", label: "Shift", value: (r) => r.shift },
            {
              key: "booking",
              label: "Booking status",
              value: (r) => r.bookingStatus,
            },
            {
              key: "comparison",
              label: "Reconciliation",
              value: (r) => r.comparison,
              render: (r) => (
                <span
                  title={r.reason}
                  className={`schedule-badge ${r.comparison === "Attended" ? "is-published" : r.comparison === "Needs review" ? "is-draft" : ""}`}
                >
                  {r.comparison}
                </span>
              ),
            },
          ]}
        />
      )}
      {entries !== null && !roster.isPending && !roster.error && (
        <DataTable
          title="Attendance report exceptions"
          rows={comparison.exceptions}
          rowKey={(r) => String(r.row)}
          empty="All report rows matched registered workers without ARC issues."
          columns={[
            { key: "row", label: "Excel row", value: (r) => r.row },
            {
              key: "arc",
              label: "ARC number",
              value: (r) => r.arc || "Missing",
            },
            {
              key: "name",
              label: "Report name",
              value: (r) => r.name || "Not provided",
            },
            { key: "reason", label: "Review reason", value: (r) => r.reason },
          ]}
        />
      )}
    </div>
  );
}
