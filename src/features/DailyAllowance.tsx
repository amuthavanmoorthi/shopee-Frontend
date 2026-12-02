import { AllowanceRateEditor } from "@/components/AllowanceRateEditor";
import { AllowanceRateCards } from "@/components/AllowanceRateCards";
import { useRows } from "@/lib/data";
import {
  parseAllowanceMatrix,
  allowanceKey,
  isTemporaryDispatch,
  allowanceSourceKey,
  editAllowanceEntry,
  type AllowanceEntry,
} from "@/lib/allowance-import";
import {
  useAllowanceMonth,
  useAllowanceYear,
  useImportAllowances,
  useEditAllowanceRate,
  allowanceSetupError,
} from "@/lib/use-daily-allowances";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Upload,
  Calculator,
  FileSpreadsheet,
} from "lucide-react";
import { AdminPageTitle } from "@/components/AdminPageTitle";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { taiwanDate } from "@/lib/utils";
import { calculateAllowanceRate } from "@/lib/allowance-calculator";
import { parseExportCsv } from "@/lib/load-shopee-export";
type Sheet = { sheet: string; data: unknown[][] };
type Preview = { name: string; sheets: Sheet[]; sheet: number };
function AllowanceCalculator() {
  const [basic, setBasic] = useState(""),
    [allowance, setAllowance] = useState("");
  let result: number | null = null,
    error = "";
  if (basic.trim() && allowance.trim()) {
    try {
      result = calculateAllowanceRate({
        basicPay: Number(basic),
        allowance: Number(allowance),
        basicUnit: "hour",
        allowanceUnit: "hour",
      });
    } catch (e) {
      error = (e as Error).message;
    }
  }
  return (
    <Card className="p-5">
      <h2 className="mb-1 flex items-center gap-2 font-semibold">
        <Calculator size={20} className="text-primary" />
        Hourly pay calculator
      </h2>
      <p className="mb-5 text-xs text-muted-foreground">
        Base hourly pay + hourly subsidy = total hourly pay, matching your
        allowance sheet.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs">
          Base hourly pay (NT$)
          <Input
            aria-label="Allowance basic pay"
            type="number"
            min="0"
            step="any"
            placeholder="For example, 240"
            value={basic}
            onChange={(e) => setBasic(e.target.value)}
          />
        </label>
        <label className="text-xs">
          Hourly subsidy (NT$)
          <Input
            aria-label="Allowance amount"
            type="number"
            min="0"
            step="any"
            placeholder="Enter 0 if none"
            value={allowance}
            onChange={(e) => setAllowance(e.target.value)}
          />
        </label>
      </div>
      <div
        className="mt-5 rounded-xl bg-primary/5 p-4"
        role="status"
        aria-label="Calculated hourly pay"
      >
        <p className="text-xs text-muted-foreground">Total hourly pay</p>
        <strong className="mt-1 block text-2xl text-primary">
          {result === null
            ? "Enter base pay and subsidy"
            : `NT$${result.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / hour`}
        </strong>
        {result !== null && (
          <p className="mt-2 text-xs text-muted-foreground">
            {basic} + {allowance} = {result.toFixed(2)}. Choose the subsidy for
            the correct warehouse, category, shift and work date. This
            calculator does not change saved shifts.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </Card>
  );
}
export function DailyAllowance() {
  const today = taiwanDate(),
    [year, setYear] = useState(Number(today.slice(0, 4))),
    [month, setMonth] = useState(today.slice(0, 7));
  const saved = useAllowanceMonth(month),
    yearData = useAllowanceYear(year),
    save = useImportAllowances();
  const mockShifts = useRows("shifts", { size: 1000 });
  const warehouses = [
    ...new Map(
      (mockShifts.data?.rows || []).map((row) => [
        row.warehouse_id || row.warehouse_name,
        {
          id: row.warehouse_id || row.warehouse_name,
          name: row.warehouse_name,
        },
      ]),
    ).values(),
  ];
  const [uploads, setUploads] = useState<Record<string, Preview>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [rateView, setRateView] = useState<"preview" | "saved" | "temporary">(
    "saved",
  );
  const [categoryFilter, setCategoryFilter] = useState("");
  const editRate = useEditAllowanceRate();
  const [overrides, setOverrides] = useState<Record<string, AllowanceEntry>>(
    {},
  );
  const [editing, setEditing] = useState<{
    entry: AllowanceEntry;
    preview: boolean;
    revision: number;
  } | null>(null);
  const [editingError, setEditingError] = useState("");
  useEffect(() => {
    if (save.isSuccess) setRateView("saved");
  }, [save.isSuccess]);
  const [mapping, setMapping] = useState<Record<string, string>>({}),
    [confirmed, setConfirmed] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    ticket = useRef(0);
  useEffect(() => {
    ticket.current++;
    setBusy(false);
    setError("");
    setConfirmed(false);
    setRateView("saved");
    setCategoryFilter("");
    setMapping({});
    setOverrides({});
    setEditing(null);
    setEditingError("");
    save.reset();
  }, [month]);
  const upload = uploads[month],
    sheet = upload?.sheets[upload.sheet];
  const parsed = useMemo(
    () => (sheet ? parseAllowanceMatrix(sheet.data, month) : null),
    [sheet, month],
  );
  const sourceWarehouses = [
    ...new Set(parsed?.entries.map((row) => row.source_warehouse) || []),
  ];
  const mapped = (parsed?.entries || []).map((sourceRow) => {
    const override = overrides[allowanceSourceKey(sourceRow)];
    const row = override
      ? {
          ...override,
          warehouse_name: sourceRow.warehouse_name,
          warehouse_id: sourceRow.warehouse_id,
        }
      : sourceRow;
    const id =
      mapping[row.source_warehouse] ||
      warehouses.find(
        (w) =>
          w.name.trim().toLowerCase() ===
          row.source_warehouse.trim().toLowerCase(),
      )?.id;
    const warehouse = warehouses.find((w) => w.id === id);
    return warehouse
      ? {
          ...row,
          warehouse_name: warehouse.name,
        }
      : row;
  });
  const keys = mapped.map(allowanceKey),
    duplicateMapping = new Set(keys).size !== keys.length;
  const label = new Date(month + "-01T12:00:00Z").toLocaleDateString("en", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Taipei",
  });
  function changeYear(next: number) {
    if (next < 1900 || next > 2100 || save.isPending) return;
    setYear(next);
    setMonth(`${next}-${month.slice(5)}`);
  }
  async function read(file: File) {
    const attempt = ++ticket.current,
      target = month;
    setBusy(true);
    setError("");
    setConfirmed(false);
    save.reset();
    try {
      if (!/\.(xlsx|csv)$/i.test(file.name))
        throw new Error("Choose an Excel .xlsx or a Google Sheets CSV export.");
      if (file.size > 5 * 1024 * 1024)
        throw new Error("Choose a file no larger than 5 MB.");
      let sheets: Sheet[];
      if (/\.csv$/i.test(file.name))
        sheets = [
          { sheet: "CSV", data: parseExportCsv(await file.text(), true) },
        ];
      else {
        const { default: readExcel } = await import("read-excel-file/browser");
        sheets = await readExcel(file);
      }
      if (
        !sheets.length ||
        sheets.length > 20 ||
        sheets.some((s) => s.data.length > 20001)
      )
        throw new Error(
          "Use 1 to 20 worksheets with at most 20,000 data rows each.",
        );
      if (attempt === ticket.current) {
        setUploads((prev) => ({
          ...prev,
          [target]: { name: file.name, sheets, sheet: 0 },
        }));
        setMapping({});
        setOverrides({});
        setRateView("preview");
        setCategoryFilter("");
      }
    } catch (e) {
      if (attempt === ticket.current)
        setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (attempt === ticket.current) setBusy(false);
      if (input.current) input.current.value = "";
    }
  }
  const imported = saved.data?.entries || [],
    visible = imported;
  const incoming = mapped;
  const temporary = (saved.data ? visible : incoming).filter((row) =>
    isTemporaryDispatch(row.category),
  );
  const displayed =
    rateView === "preview"
      ? incoming
      : rateView === "temporary"
        ? temporary
        : visible;

  const canImport =
    !!parsed?.entries.length &&
    !parsed.errors.length &&
    !duplicateMapping &&
    confirmed &&
    !save.isPending &&
    !busy &&
    !saved.isPending &&
    !saved.error;
  return (
    <div className="space-y-6">
      <header className="admin-page-header">
        <AdminPageTitle
          title="Hourly Pay Management"
          description="Monthly basic pay and hourly subsidies, with pay recommendations for shift planning."
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous allowance year"
            onClick={() => changeYear(year - 1)}
          >
            <ChevronLeft />
          </Button>
          <span
            className="min-w-16 text-center text-xl font-bold"
            aria-live="polite"
          >
            {year}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next allowance year"
            onClick={() => changeYear(year + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </header>
      <div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
        aria-label="Allowance months"
      >
        {Array.from({ length: 12 }, (_, index) => {
          const value = `${year}-${String(index + 1).padStart(2, "0")}`,
            title = new Date(value + "-01T12:00:00Z").toLocaleDateString("en", {
              month: "long",
              timeZone: "Asia/Taipei",
            }),
            record = yearData.data?.find((row) => row.month === value);
          return (
            <button
              key={value}
              disabled={save.isPending}
              aria-label={`Allowance for ${title} ${year}`}
              aria-pressed={month === value}
              onClick={() => setMonth(value)}
              className={`rounded-2xl border p-4 text-left transition-colors focus-visible:outline focus-visible:outline-primary ${month === value ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"}`}
            >
              <CalendarDays size={22} className="mb-3 text-primary" />
              <strong className="block text-sm">{title}</strong>
              <span className="mt-2 block text-[11px] text-muted-foreground">
                {record
                  ? `${record.record_count} rates saved`
                  : uploads[value]
                    ? "Upload ready for review"
                    : "No allowance imported"}
              </span>
            </button>
          );
        })}
      </div>
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{label}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              First import records the supplied month. Later uploads replace
              today's and future rates for this month; past records stay
              unchanged.
            </p>
          </div>
          <Button
            disabled={busy || save.isPending}
            onClick={() => input.current?.click()}
          >
            <Upload size={17} />
            {busy
              ? "Reading sheet..."
              : saved.data
                ? "Upload updated allowance"
                : "Upload this month's allowance"}
          </Button>
        </div>
        <input
          ref={input}
          className="sr-only"
          type="file"
          accept=".xlsx,.csv"
          aria-label="Upload monthly allowance file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void read(file);
          }}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          Excel .xlsx or a CSV exported from Google Sheets. Maximum 5 MB. Review
          the extracted rates before importing.
        </p>
        {saved.error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {allowanceSetupError(saved.error)}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {save.error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {allowanceSetupError(save.error)}
          </p>
        )}
        {save.isSuccess && (
          <p
            role="status"
            className="mt-3 text-sm text-emerald-700 dark:text-emerald-300"
          >
            Allowance imported for {month}. Existing shifts have not been
            changed.
          </p>
        )}
      </Card>
      <details className="allowance-calculator rounded-2xl border bg-card">
        <summary className="cursor-pointer px-5 py-3 font-semibold">
          Hourly pay calculator
        </summary>
        <AllowanceCalculator key={month} />
      </details>
      {upload && (
        <Card className="min-w-0 space-y-4 overflow-hidden p-5">
          <div>
            <h2 className="font-semibold">Review allowance import</h2>
            <p className="mt-1 break-all text-xs text-muted-foreground">
              {upload.name} - Preview only until you confirm import
            </p>
          </div>
          <label className="block max-w-sm text-xs">
            Worksheet
            <select
              className="allowance-select"
              aria-label="Allowance worksheet"
              disabled={save.isPending}
              value={upload.sheet}
              onChange={(e) => {
                setUploads((prev) => ({
                  ...prev,
                  [month]: { ...upload, sheet: Number(e.target.value) },
                }));
                setConfirmed(false);
                setOverrides({});
                save.reset();
              }}
            >
              {upload.sheets.map((s, index) => (
                <option key={index} value={index}>
                  {s.sheet}
                </option>
              ))}
            </select>
          </label>
          {parsed && (
            <>
              <p className="text-sm">
                {mapped.length} daily rate records across{" "}
                {sourceWarehouses.length} warehouse(s). Each time option is a
                separate recommendation.
              </p>
              {parsed.errors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-xl bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <strong>Correct these source errors before importing:</strong>
                  <ul className="mt-2 list-disc pl-5">
                    {parsed.errors.slice(0, 20).map((message, i) => (
                      <li key={i}>{message}</li>
                    ))}
                  </ul>
                </div>
              )}
              {parsed.warnings.length > 0 && (
                <details className="rounded-xl border p-3 text-xs" open>
                  <summary className="cursor-pointer font-semibold">
                    Review {parsed.warnings.length} source notice(s)
                  </summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {parsed.warnings.slice(0, 20).map((message, i) => (
                      <li key={i}>{message}</li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {sourceWarehouses.map((source) => (
                  <label key={source} className="text-xs">
                    App warehouse for {source}
                    <select
                      aria-label={`Map allowance warehouse ${source}`}
                      className="allowance-select"
                      disabled={save.isPending}
                      value={
                        mapping[source] ||
                        warehouses.find(
                          (w) =>
                            w.name.trim().toLowerCase() ===
                            source.trim().toLowerCase(),
                        )?.id ||
                        ""
                      }
                      onChange={(e) => {
                        setMapping((prev) => ({
                          ...prev,
                          [source]: e.target.value,
                        }));
                        setConfirmed(false);
                      }}
                    >
                      <option value="">Use source name: {source}</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Map Chinese source names to your app's warehouses so
                recommendations match. Category and shift labels are preserved.
                Unspecified times require admin verification.
              </p>
              {duplicateMapping && (
                <p role="alert" className="text-sm text-destructive">
                  Warehouse mapping creates duplicate rates. Choose separate
                  warehouse mappings.
                </p>
              )}
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={confirmed}
                  disabled={save.isPending}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {saved.data
                  ? "I reviewed the rates and will replace today's and future allowance records for this month. Past rates stay unchanged."
                  : "I reviewed the rates and will import this first monthly record, including its supplied past dates."}
              </label>
              <Button
                disabled={!canImport}
                onClick={() =>
                  save.mutate({ month, entries: mapped, file: upload.name })
                }
              >
                {save.isPending ? "Importing..." : "Import reviewed allowances"}
              </Button>
              <details className="text-xs">
                <summary className="cursor-pointer font-semibold">
                  Original sheet preview
                </summary>
                <div
                  className="mt-3 overflow-x-auto"
                  role="region"
                  aria-label="Allowance sheet preview"
                  tabIndex={0}
                >
                  <table className="w-full text-left text-xs">
                    <tbody>
                      {sheet?.data.slice(0, 15).map((row, index) => (
                        <tr
                          key={index}
                          className={
                            index === 0
                              ? "bg-muted/40 font-semibold"
                              : "border-t"
                          }
                        >
                          {row.slice(0, 12).map((cell, column) => (
                            <td
                              key={column}
                              className="whitespace-nowrap border-r px-3 py-3"
                            >
                              {cell instanceof Date
                                ? cell.toISOString().slice(0, 10)
                                : String(cell ?? "")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-muted-foreground">
                  First 15 rows and 12 columns.
                </p>
              </details>
            </>
          )}
        </Card>
      )}
      <Card className="min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
          <div>
            <h2 className="font-semibold">Hourly pay rates</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              All dates are shown side by side. Scroll across the month and
              click a rate to edit.
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {label} - Full month
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/20 px-5 py-3">
          <div
            className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border bg-card p-1"
            role="group"
            aria-label="Allowance rate view"
          >
            <Button
              size="sm"
              variant={rateView === "preview" ? "default" : "ghost"}
              aria-pressed={rateView === "preview"}
              disabled={!upload}
              onClick={() => {
                setRateView("preview");
                setCategoryFilter("");
              }}
            >
              Upload preview ({incoming.length})
            </Button>
            <Button
              size="sm"
              variant={rateView === "saved" ? "default" : "ghost"}
              aria-pressed={rateView === "saved"}
              onClick={() => {
                setRateView("saved");
                setCategoryFilter("");
              }}
            >
              Saved history ({visible.length})
            </Button>
            <Button
              size="sm"
              variant={rateView === "temporary" ? "default" : "ghost"}
              aria-pressed={rateView === "temporary"}
              onClick={() => {
                setRateView("temporary");
                setCategoryFilter("");
              }}
            >
              Temporary Dispatch / {"\u81e8\u6642\u6d3e\u9063"} (
              {temporary.length})
            </Button>
          </div>
          {rateView !== "temporary" && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Category
              <select
                className="allowance-select !m-0 !w-auto"
                aria-label="Filter allowance category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All categories</option>
                {[
                  ...new Set(
                    (rateView === "preview" ? incoming : visible).map(
                      (row) => row.category,
                    ),
                  ),
                ].map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="px-5 pt-4">
          {rateView === "temporary" && (
            <>
              <h3 className="font-semibold">
                Temporary Dispatch / {"\u81e8\u6642\u6d3e\u9063"}
              </h3>
              <p className="mb-2 mt-1 text-xs text-muted-foreground">
                Part-time shift pay recommendations use this category only.
              </p>
            </>
          )}

          <p className="text-xs text-muted-foreground">
            {rateView === "preview"
              ? "Upload preview - not saved until imported."
              : saved.data
                ? `Saved revision ${saved.data.revision}. Source: ${saved.data.file_name}`
                : "No allowance imported for this month yet."}
          </p>
        </div>
        <div
          className="p-5"
          role="region"
          aria-label={
            rateView === "preview"
              ? "Incoming hourly pay rates"
              : rateView === "temporary"
                ? "Temporary dispatch allowance rates"
                : "Saved hourly pay rates"
          }
        >
          <AllowanceRateCards
            entries={displayed.filter(
              (row) => !categoryFilter || row.category === categoryFilter,
            )}
            preview={
              rateView === "preview" ||
              (rateView === "temporary" && !saved.data)
            }
            month={month}
            allowPastEdits={
              (rateView === "preview" ||
                (rateView === "temporary" && !saved.data)) &&
              !saved.data
            }
            onEdit={(entry) => {
              setEditingError("");
              editRate.reset();
              setEditing({
                entry,
                preview:
                  rateView === "preview" ||
                  (rateView === "temporary" && !saved.data),
                revision: saved.data?.revision || 0,
              });
            }}
          />
        </div>
      </Card>
      {editing && (
        <AllowanceRateEditor
          key={allowanceSourceKey(editing.entry)}
          entry={editing.entry}
          preview={editing.preview}
          busy={editRate.isPending}
          error={
            editingError ||
            (editRate.error instanceof Error ? editRate.error.message : "")
          }
          onClose={() => {
            setEditing(null);
            editRate.reset();
            setEditingError("");
          }}
          onSave={(basicPay, allowance) => {
            if (editing.preview) {
              if (saved.data && editing.entry.work_date < today) {
                setEditingError(
                  "Past saved rates cannot be changed by a new upload.",
                );
                return;
              }
              try {
                const changed = editAllowanceEntry(
                  editing.entry,
                  basicPay,
                  allowance,
                );
                setOverrides((prev) => ({
                  ...prev,
                  [allowanceSourceKey(editing.entry)]: changed,
                }));
                setConfirmed(false);
                save.reset();
                setEditing(null);
              } catch (e) {
                setEditingError((e as Error).message);
              }
            } else
              editRate.mutate(
                {
                  entry: editing.entry,
                  basicPay,
                  allowance,
                  revision: editing.revision,
                },
                { onSuccess: () => setEditing(null) },
              );
          }}
        />
      )}
    </div>
  );
}
