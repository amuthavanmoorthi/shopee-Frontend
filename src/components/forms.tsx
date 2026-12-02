import { Localized } from "@/lib/locale";
import { useState, type FormEvent } from "react";
import { Input, Textarea } from "./ui/input";
import { Button } from "./ui/button";
import { useRows } from "@/lib/data";
import type { Table } from "@/lib/types";
import { cn } from "@/lib/utils";
export interface Field {
  key: string;
  label: string;
  type?:
    | "text"
    | "email"
    | "date"
    | "time"
    | "datetime-local"
    | "number"
    | "textarea"
    | "select"
    | "checkbox"
    | "json"
    | "password"
    | "url";
  required?: boolean;
  options?: string[];
  ref?: Table;
  min?: number;
  help?: string;
}
export function Select({
  label,
  children,
  className,
  ...props
}: React.ComponentProps<"select"> & {
  label?: string;
}) {
  return (
    <Localized>
      {
        <select
          data-slot="select"
          aria-label={label}
          className={cn(
            "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
        >
          {children}
        </select>
      }
    </Localized>
  );
}
function Reference({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: string;
  onChange: (v: string) => void;
}) {
  const [search, setSearch] = useState("");
  const column =
    field.ref === "employees"
      ? "first_name"
      : field.ref === "workers" || field.ref === "profiles"
        ? "full_name"
        : field.ref === "shifts"
          ? "title"
          : "name";
  const result = useRows(field.ref!, {
    size: 100,
    search,
    searchColumn: column,
    order: column,
    eq:
      field.ref === "profiles"
        ? {
            role: "admin",
          }
        : {},
  });
  return (
    <Localized>
      {
        <div className="space-y-1">
          <Input
            aria-label={`Search ${field.label}`}
            placeholder={`Find ${field.label.toLowerCase()}…`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label={field.label}
            value={value}
            required={field.required}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">Select {field.label.toLowerCase()}</option>
            {value &&
              !result.data?.rows.some((row) => String(row.id) === value) && (
                <option value={value}>{value}</option>
              )}
            {result.data?.rows.map((row) => {
              const r = row as unknown as Record<string, unknown>;
              return (
                <option key={String(r.id)} value={String(r.id)}>
                  {String(
                    r.full_name ||
                      r.name ||
                      r.title ||
                      `${r.first_name} ${r.last_name}`,
                  )}{" "}
                  {r.employee_id ? `· ${r.employee_id}` : ""}
                </option>
              );
            })}
          </Select>
          {result.error && (
            <p className="text-xs text-destructive">{result.error.message}</p>
          )}
        </div>
      }
    </Localized>
  );
}
export function RecordForm({
  fields,
  initial = {},
  onSubmit,
  pending = false,
  submitLabel = "Save changes",
}: {
  fields: Field[];
  initial?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<unknown>;
  pending?: boolean;
  submitLabel?: string;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() =>
      Object.fromEntries(
        fields.map((f) => [
          f.key,
          f.type === "json"
            ? JSON.stringify(initial[f.key] ?? {}, null, 2)
            : (initial[f.key] ?? (f.type === "checkbox" ? false : "")),
        ]),
      ),
    ),
    [error, setError] = useState("");
  const set = (key: string, value: unknown) =>
    setValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const parsed: Record<string, unknown> = {};
      for (const field of fields) {
        const value = values[field.key];
        if (field.type === "json") {
          const json = JSON.parse(String(value));
          if (!json || Array.isArray(json) || typeof json !== "object")
            throw new Error(`${field.label} must be a JSON object`);
          parsed[field.key] = json;
        } else if (field.type === "number") {
          parsed[field.key] = value === "" ? 0 : Number(value);
          if (!Number.isFinite(parsed[field.key]))
            throw new Error(`${field.label} must be a number`);
        } else if (field.type === "datetime-local") {
          parsed[field.key] = value
            ? new Date(String(value)).toISOString()
            : null;
        } else if (field.ref || ["date", "time"].includes(field.type ?? "")) {
          parsed[field.key] = value || null;
        } else parsed[field.key] = value;
      }
      await onSubmit(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <Localized>
      {
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <div
                key={field.key}
                className={
                  ["textarea", "json"].includes(field.type ?? "")
                    ? "sm:col-span-2"
                    : ""
                }
              >
                <label
                  className="mb-1.5 block text-xs font-semibold text-foreground/80"
                  htmlFor={`field-${field.key}`}
                >
                  {field.label}
                  {field.required && (
                    <span aria-hidden="true" className="ml-1 text-primary">
                      *
                    </span>
                  )}
                </label>
                {field.ref ? (
                  <Reference
                    field={field}
                    value={String(values[field.key] ?? "")}
                    onChange={(v) => set(field.key, v)}
                  />
                ) : field.type === "select" ? (
                  <Select
                    id={`field-${field.key}`}
                    value={String(values[field.key])}
                    required={field.required}
                    onChange={(e) => set(field.key, e.target.value)}
                  >
                    <option value="">Select…</option>
                    {field.options?.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </Select>
                ) : field.type === "checkbox" ? (
                  <input
                    id={`field-${field.key}`}
                    type="checkbox"
                    className="size-5 accent-primary"
                    checked={Boolean(values[field.key])}
                    onChange={(e) => set(field.key, e.target.checked)}
                  />
                ) : field.type === "textarea" || field.type === "json" ? (
                  <Textarea
                    id={`field-${field.key}`}
                    required={field.required}
                    rows={field.type === "json" ? 7 : 3}
                    className={field.type === "json" ? "font-mono text-xs" : ""}
                    value={String(values[field.key])}
                    onChange={(e) => set(field.key, e.target.value)}
                  />
                ) : (
                  <Input
                    id={`field-${field.key}`}
                    type={field.type ?? "text"}
                    required={field.required}
                    min={field.min}
                    step={field.type === "number" ? "any" : undefined}
                    value={String(values[field.key])}
                    onChange={(e) => set(field.key, e.target.value)}
                  />
                )}{" "}
                {field.help && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {field.help}
                  </p>
                )}
              </div>
            ))}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </form>
      }
    </Localized>
  );
}
