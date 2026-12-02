import { useMemo, useState, type ReactNode } from "react";
import { ArrowDownUp, Download } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { csv } from "@/lib/utils";

export interface TableColumn<T> {
  key: string;
  label: string;
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  wrap?: boolean;
}
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  title,
  empty = "No records to display.",
  exportName,
  toolbar,
  searchable = true,
}: {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  title: string;
  empty?: string;
  exportName?: string;
  toolbar?: ReactNode;
  searchable?: boolean;
}) {
  const [search, setSearch] = useState(""),
    [sort, setSort] = useState(""),
    [descending, setDescending] = useState(false),
    [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    const result = rows.filter((row) =>
      columns.some((c) =>
        String(c.value(row)).toLowerCase().includes(search.toLowerCase()),
      ),
    );
    const column = columns.find((c) => c.key === sort);
    return column
      ? result.sort(
          (a, b) =>
            String(column.value(a)).localeCompare(
              String(column.value(b)),
              undefined,
              { numeric: true },
            ) * (descending ? -1 : 1),
        )
      : result;
  }, [rows, columns, search, sort, descending]);
  const visiblePage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 25) - 1),
  );
  function download() {
    const body = csv(
      filtered.map((row) =>
        Object.fromEntries(columns.map((c) => [c.label, c.value(row)])),
      ),
    );
    const url = URL.createObjectURL(
      new Blob(["\ufeff", body], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="min-w-0 rounded-xl border bg-card" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <h2 className="font-semibold">{title}</h2>
        <div className="flex flex-wrap gap-2">
          {toolbar}
          {searchable && (
            <Input
              className="w-56"
              aria-label={`Search ${title}`}
              placeholder="Search all columns…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          )}
          {exportName && (
            <Button variant="outline" onClick={download}>
              <Download size={14} />
              Export CSV
            </Button>
          )}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/35">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 text-xs font-medium text-muted-foreground"
                >
                  <button
                    className="flex items-center gap-2"
                    onClick={() => {
                      setSort(c.key);
                      setDescending(sort === c.key ? !descending : false);
                    }}
                  >
                    {c.label}
                    <ArrowDownUp size={12} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered
              .slice(visiblePage * 25, visiblePage * 25 + 25)
              .map((row) => (
                <tr key={rowKey(row)} className="border-t hover:bg-muted/20">
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-4 py-3 align-top ${c.wrap ? "min-w-48 max-w-sm whitespace-normal" : "whitespace-nowrap"}`}
                    >
                      {c.render ? c.render(row) : String(c.value(row)) || "—"}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="p-10 text-center text-sm text-muted-foreground">
            {empty}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between border-t p-3 text-xs text-muted-foreground">
        <span>
          Page {visiblePage + 1} of{" "}
          {Math.max(1, Math.ceil(filtered.length / 25))}
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!visiblePage}
            onClick={() => setPage(visiblePage - 1)}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={(visiblePage + 1) * 25 >= filtered.length}
            onClick={() => setPage(visiblePage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </section>
  );
}
