export type AttendanceEntry = { row: number; arc: string; name: string };
export type RegistrationRow = {
  bookingId: string;
  workerId: string;
  name: string;
  arc: string;
  warehouse: string;
  shift: string;
  bookingStatus: string;
};
export type ComparisonStatus =
  "Not compared" | "Attended" | "Not found in report" | "Needs review";
export type AttendanceReport = {
  id: string;
  work_date: string;
  warehouse_key: string;
  shift_id: string | null;
  file_name: string;
  sheet_name: string;
  entries: AttendanceEntry[];
  created_at: string;
};
export function normalizeArc(value: unknown): string {
  return String(value ?? "")
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[\s\u200B-\u200D\uFEFF-]/g, "");
}
export function validArc(value: string) {
  return /^(?:[A-Z][0-9]{9}|[A-Z]{2}[0-9]{8})$/.test(value);
}
const headerKey = (value: unknown) =>
  String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s_.()（）-]/g, "");
export function suggestAttendanceColumns(data: unknown[][]) {
  for (let row = 0; row < Math.min(20, data.length); row++) {
    const keys = data[row].map(headerKey);
    const arc = keys.findIndex((key) =>
      [
        "arc",
        "arcno",
        "arcnumber",
        "居留證",
        "居留證號",
        "居留證號碼",
        "居留證字號",
      ].includes(key),
    );
    if (arc >= 0)
      return {
        header: row,
        arc,
        name: keys.findIndex((key) =>
          ["name", "fullname", "姓名", "英文姓名"].includes(key),
        ),
      };
  }
  return { header: 0, arc: -1, name: -1 };
}
export function attendanceEntries(
  data: unknown[][],
  header: number,
  arcColumn: number,
  nameColumn: number,
): AttendanceEntry[] {
  if (arcColumn < 0) return [];
  if (data.length > 20001)
    throw new Error("Use a worksheet with at most 20,000 attendance rows.");
  return data.flatMap((row, index) => {
    if (
      index <= header ||
      row.every(
        (cell) =>
          cell === null || cell === undefined || String(cell).trim() === "",
      )
    )
      return [];
    return [
      {
        row: index + 1,
        arc: String(row[arcColumn] ?? "").slice(0, 128),
        name:
          nameColumn >= 0 ? String(row[nameColumn] ?? "").slice(0, 160) : "",
      },
    ];
  });
}
export function reconcileAttendance(
  registrations: RegistrationRow[],
  entries: AttendanceEntry[] | null,
) {
  const registeredArcs = new Map<string, RegistrationRow[]>();
  for (const row of registrations) {
    const arc = normalizeArc(row.arc);
    if (validArc(arc)) {
      const matches = registeredArcs.get(arc) || [];
      matches.push(row);
      registeredArcs.set(arc, matches);
    }
  }
  const reportedArcs = new Map<string, AttendanceEntry[]>();
  for (const row of entries || []) {
    const arc = normalizeArc(row.arc);
    if (validArc(arc)) {
      const matches = reportedArcs.get(arc) || [];
      matches.push(row);
      reportedArcs.set(arc, matches);
    }
  }
  const registered = registrations.map((row) => {
    const arc = normalizeArc(row.arc),
      found = reportedArcs.get(arc) || [];
    let comparison: ComparisonStatus = "Not compared",
      reason = "Upload an attendance list to compare.";
    if (entries !== null) {
      if (!validArc(arc)) {
        comparison = "Needs review";
        reason = "Registration has no valid ARC number.";
      } else if ((registeredArcs.get(arc)?.length || 0) > 1) {
        comparison = "Needs review";
        reason =
          "Multiple registrations have this ARC; attendance cannot be assigned to a shift automatically.";
      } else if (found.length > 1) {
        comparison = "Needs review";
        reason = `ARC occurs on report rows ${found.map((r) => r.row).join(", ")}.`;
      } else if (found.length === 1) {
        comparison = "Attended";
        reason = `Exact normalized ARC match on report row ${found[0].row}.`;
      } else {
        comparison = "Not found in report";
        reason =
          "Not listed in this uploaded scope; this is not a confirmed absence.";
      }
    }
    return { ...row, comparison, reason };
  });
  const exceptions = (entries || []).flatMap((row) => {
    const arc = normalizeArc(row.arc),
      matches = registeredArcs.get(arc) || [];
    const reason = !validArc(arc)
      ? "Invalid or missing ARC"
      : (reportedArcs.get(arc)?.length || 0) > 1
        ? "Duplicate ARC"
        : matches.length > 1
          ? "Ambiguous registration"
          : matches.length === 0
            ? "Unregistered attendee"
            : null;
    return reason ? [{ ...row, normalizedArc: arc, reason }] : [];
  });
  const unmatchedDuplicateArcs = new Set(
    exceptions
      .filter(
        (r) =>
          r.reason === "Duplicate ARC" && !registeredArcs.has(r.normalizedArc),
      )
      .map((r) => r.normalizedArc),
  );
  return {
    registered,
    exceptions,
    attended: registered.filter((r) => r.comparison === "Attended").length,
    notFound: registered.filter((r) => r.comparison === "Not found in report")
      .length,
    needsReview:
      registered.filter((r) => r.comparison === "Needs review").length +
      exceptions.filter((r) => r.reason === "Invalid or missing ARC").length +
      unmatchedDuplicateArcs.size,
    unregistered: new Set(
      exceptions
        .filter((r) => r.reason === "Unregistered attendee")
        .map((r) => r.normalizedArc),
    ).size,
  };
}
