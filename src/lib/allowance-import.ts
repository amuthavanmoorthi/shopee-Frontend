export type AllowanceEntry = {
  work_date: string;
  warehouse_name: string;
  source_warehouse: string;
  warehouse_id?: string;
  category: string;
  shift_label: string;
  start_time: string;
  end_time: string;
  basic_pay: number;
  allowance: number;
  hourly_rate: number;
  source_total: number | null;
  source_row: number;
  date_group: string;
  source_file?: string;
  imported_at?: string;
  manual_override?: boolean;
  original_source_total?: number | null;
  edited_at?: string;
};
export type AllowanceParse = {
  entries: AllowanceEntry[];
  warnings: string[];
  errors: string[];
};
export const allowanceKey = (r: AllowanceEntry) =>
  JSON.stringify([
    r.work_date,
    r.warehouse_id || r.warehouse_name.trim().toLowerCase(),
    r.category,
    r.shift_label,
    r.start_time,
    r.end_time,
  ]);
const text = (v: unknown) =>
  String(v ?? "")
    .normalize("NFKC")
    .trim();
const key = (v: unknown) => text(v).replace(/\s/g, "");
function dateValue(year: string, month: number, day: number) {
  const value = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  if (new Date(value + "T12:00:00Z").toISOString().slice(0, 10) !== value)
    throw new Error(`Invalid work date ${value}.`);
  return value;
}
export function allowanceDates(label: string, month: string): string[] {
  const result = new Set<string>();
  const pattern =
    /(\d{1,2})\/(\d{1,2})(?:\s*[-~??]\s*(?:(\d{1,2})\/)?(\d{1,2}))?/g;
  for (const match of label.matchAll(pattern)) {
    const start = dateValue(
      month.slice(0, 4),
      Number(match[1]),
      Number(match[2]),
    );
    const end = match[4]
      ? dateValue(
          month.slice(0, 4),
          Number(match[3] || match[1]),
          Number(match[4]),
        )
      : start;
    if (start.slice(0, 7) !== month || end.slice(0, 7) !== month || end < start)
      throw new Error(`Date group is outside ${month}: ${label}`);
    for (let date = start; date <= end;) {
      result.add(date);
      const next = new Date(date + "T12:00:00Z");
      next.setUTCDate(next.getUTCDate() + 1);
      date = next.toISOString().slice(0, 10);
    }
  }
  if (!result.size) throw new Error(`No dates found in group: ${label}`);
  return [...result].sort();
}
export function allowanceTimes(
  value: string,
): { start_time: string; end_time: string }[] {
  const normalized = value.normalize("NFKC").replace(/[??~?]/g, "-");
  const matches = [
    ...normalized.matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g),
  ];
  return matches.map((m) => {
    if (
      Number(m[1]) > 23 ||
      Number(m[3]) > 23 ||
      Number(m[2]) > 59 ||
      Number(m[4]) > 59
    )
      throw new Error(`Invalid shift times: ${value}`);
    const start_time = `${m[1].padStart(2, "0")}:${m[2]}`,
      end_time = `${m[3].padStart(2, "0")}:${m[4]}`;
    if (start_time === end_time)
      throw new Error(`Shift start and end match: ${value}`);
    return { start_time, end_time };
  });
}
const amount = (v: unknown) => {
  const source = text(v)
    .replace(/^NT\$\s*/i, "")
    .replace(/,/g, "");
  if (!source || !/^\d+(?:\.\d+)?$/.test(source))
    throw new Error(`Invalid pay amount: ${text(v) || "blank"}`);
  const n = Number(source);
  if (!Number.isFinite(n)) throw new Error("Invalid pay amount.");
  return n;
};
export function parseAllowanceMatrix(
  data: unknown[][],
  month: string,
): AllowanceParse {
  const result: AllowanceParse = { entries: [], warnings: [], errors: [] };
  if (!/^\d{4}-\d{2}$/.test(month) || data.length > 20001)
    return {
      ...result,
      errors: ["Choose a month and a sheet with at most 20,000 data rows."],
    };
  let warehouse = "",
    category = "",
    time = "",
    header = -1;
  let columns = { warehouse: -1, category: -1, shift: -1, time: -1, basic: -1 };
  let groups: {
    label: string;
    dates: string[];
    subsidy: number;
    total: number | null;
  }[] = [];
  for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
    if (result.entries.length > 20000) break;
    const row = data[rowIndex],
      keys = row.map(key);
    const basic = keys.indexOf("\u5e95\u85aa"),
      warehouseColumn = keys.indexOf("\u5009\u5225");
    if (basic >= 0 && warehouseColumn >= 0) {
      warehouse = "";
      category = "";
      time = "";
      header = rowIndex;
      groups = [];
      columns = {
        warehouse: warehouseColumn,
        category: keys.indexOf("\u985e\u5225"),
        shift: keys.indexOf("\u73ed\u5225"),
        time: keys.indexOf("\u6642\u6bb5"),
        basic,
      };
      if (Object.values(columns).some((n) => n < 0)) {
        result.errors.push(
          `Row ${rowIndex + 1}: Missing warehouse/category/shift/time/base-pay header.`,
        );
        continue;
      }
      try {
        const bands = (data[rowIndex - 1] || [])
          .map(text)
          .filter((cell) => /\d{1,2}\/\d{1,2}/.test(cell));
        const subsidies = keys.flatMap((v, i) =>
          v === "\u6a94\u671f\u6d25\u8cbc" ? [i] : [],
        );
        if (bands.length !== subsidies.length || !bands.length)
          throw new Error("Date groups and subsidy columns do not match.");
        const defaults = bands
          .map((label, i) => (/\u6392\u9664/.test(label) ? i : -1))
          .filter((i) => i >= 0);
        if (defaults.length !== 1)
          throw new Error(
            "Each warehouse block needs one normal date group excluding the special dates.",
          );
        const parsed = bands.map((label) => allowanceDates(label, month)),
          special = new Set<string>();
        parsed.forEach((dates, i) => {
          if (i === defaults[0]) return;
          for (const date of dates) {
            if (special.has(date))
              throw new Error(`Overlapping special date groups on ${date}.`);
            special.add(date);
          }
        });
        groups = bands.map((label, i) => ({
          label,
          dates:
            i === defaults[0]
              ? parsed[i].filter((d) => !special.has(d))
              : parsed[i],
          subsidy: subsidies[i],
          total:
            keys[subsidies[i] + 1] === "\u7e3d\u6642\u85aa"
              ? subsidies[i] + 1
              : null,
        }));
        for (const group of groups)
          if (group.total === null)
            result.warnings.push(
              `Row ${rowIndex + 1}: ${group.label}: total column is missing; total will be calculated.`,
            );
      } catch (e) {
        result.errors.push(`Row ${rowIndex + 1}: ${(e as Error).message}`);
      }
      continue;
    }
    if (row.some((cell) => /\u6392\u9664\u53f3\u5217/.test(text(cell))))
      continue;
    if (row.every((cell) => !text(cell))) {
      warehouse = "";
      category = "";
      time = "";
      continue;
    }
    if (header < 0 || !groups.length || !text(row[columns.basic])) continue;
    try {
      if (text(row[columns.warehouse])) {
        warehouse = text(row[columns.warehouse]);
        category = "";
        time = "";
      }
      if (
        text(row[columns.category]) &&
        text(row[columns.category]) !== category
      ) {
        category = text(row[columns.category]);
        time = "";
      }
      const shift_label = text(row[columns.shift]);
      if (!warehouse || !category || !shift_label)
        throw new Error("Warehouse, category or shift label is missing.");
      if (text(row[columns.time])) time = text(row[columns.time]);
      let times = allowanceTimes(time);
      if (!times.length) {
        times = [{ start_time: "", end_time: "" }];
        result.warnings.push(
          `Row ${rowIndex + 1}: ${warehouse} / ${category} / ${shift_label}: time is unspecified; admin must verify it.`,
        );
      }
      const basic_pay = amount(row[columns.basic]);
      for (const group of groups) {
        const allowance = amount(row[group.subsidy]),
          hourly_rate =
            Math.round((basic_pay + allowance + Number.EPSILON) * 100) / 100;
        const source_total =
          group.total !== null && text(row[group.total])
            ? amount(row[group.total])
            : null;
        if (hourly_rate <= 0) throw new Error("Hourly pay must be positive.");
        if (
          source_total !== null &&
          Math.abs(source_total - hourly_rate) > 0.005
        )
          throw new Error(
            `${group.label}: base ${basic_pay} + subsidy ${allowance} = ${hourly_rate}, but sheet total is ${source_total}.`,
          );
        if (source_total === null && group.total !== null)
          result.warnings.push(
            `Row ${rowIndex + 1}: ${group.label}: missing total; calculated ${hourly_rate}.`,
          );
        for (const work_date of group.dates)
          for (const span of times)
            result.entries.push({
              work_date,
              warehouse_name: warehouse,
              source_warehouse: warehouse,
              category,
              shift_label,
              ...span,
              basic_pay,
              allowance,
              hourly_rate,
              source_total,
              source_row: rowIndex + 1,
              date_group: group.label,
            });
      }
    } catch (e) {
      result.errors.push(`Row ${rowIndex + 1}: ${(e as Error).message}`);
    }
  }
  if (result.entries.length > 20000)
    result.errors.push(
      "Expanded allowance records exceed 20,000. Split the source into smaller monthly files.",
    );
  if (header < 0)
    result.errors.push(
      "The expected warehouse/category/shift/time/base-pay matrix header was not found.",
    );
  const seen = new Set<string>();
  for (const entry of result.entries) {
    const identity = allowanceKey(entry);
    if (seen.has(identity))
      result.errors.push(
        `Duplicate allowance on ${entry.work_date}, row ${entry.source_row}.`,
      );
    seen.add(identity);
  }
  if (!result.entries.length && !result.errors.length)
    result.errors.push("No allowance rows were found.");
  return result;
}
export function mergeAllowanceMonth(
  previous: AllowanceEntry[] | null,
  incoming: AllowanceEntry[],
  today: string,
) {
  return previous === null
    ? incoming
    : [
        ...previous.filter((row) => row.work_date < today),
        ...incoming.filter((row) => row.work_date >= today),
      ];
}
export function allowanceRecommendations(
  entries: AllowanceEntry[],
  date: string,
  warehouse: { id?: string; name: string },
  start?: string,
  end?: string,
) {
  return entries.filter(
    (row) =>
      row.work_date === date &&
      (row.warehouse_id
        ? row.warehouse_id === warehouse.id
        : row.warehouse_name.trim().toLowerCase() ===
          warehouse.name.trim().toLowerCase()) &&
      (!start || !end || !row.start_time || (row.start_time === start && row.end_time === end)),
  );
}

export function isTemporaryDispatch(category: string) {
  const normalized = category
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s-]/g, "");
  return (
    normalized === "\u81e8\u6642\u6d3e\u9063" ||
    normalized === "temporarydispatch"
  );
}

export const allowanceSourceKey = (row: AllowanceEntry) =>
  JSON.stringify([
    row.work_date,
    row.source_warehouse,
    row.category,
    row.shift_label,
    row.start_time,
    row.end_time,
  ]);
export function editAllowanceEntry(
  row: AllowanceEntry,
  basic_pay: number,
  allowance: number,
): AllowanceEntry {
  if (
    !Number.isFinite(basic_pay) ||
    !Number.isFinite(allowance) ||
    basic_pay < 0 ||
    allowance < 0
  )
    throw new Error("Enter valid non-negative amounts.");
  const hourly_rate =
    Math.round((basic_pay + allowance + Number.EPSILON) * 100) / 100;
  if (hourly_rate <= 0) throw new Error("Total hourly pay must be positive.");
  return {
    ...row,
    basic_pay,
    allowance,
    hourly_rate,
    original_source_total:
      row.original_source_total === undefined
        ? row.source_total
        : row.original_source_total,
    source_total: null,
    manual_override: true,
  };
}
