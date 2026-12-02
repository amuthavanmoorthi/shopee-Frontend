import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";
export type ShopeeExportRow = {
  work_date: string;
  warehouse_name: string;
  start_time: string;
  end_time: string;
  agency_name: string;
  full_name: string;
  chinese_name: string;
  phone: string;
  gender: string;
  date_of_birth: string | null;
  arc_number: string | null;
  nationality: string;
  permit_expiry: string | null;
  arc_expiry: string | null;
  safety_training_completed?: boolean;
  shuttle_bus?: boolean;
};
const columns = "ABCDEFGHIJKLMNOPQRST".split("");
const xmlText = (value: string) =>
  value
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
function excelDate(value: string | null): number | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new Error("Export contains an invalid date.");
  const milliseconds = Date.parse(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(milliseconds) ||
    new Date(milliseconds).toISOString().slice(0, 10) !== value
  )
    throw new Error("Export contains an invalid date.");
  return (milliseconds - Date.UTC(1899, 11, 30)) / 86400000;
}
export function shopeeCells(row: ShopeeExportRow): (string | number | null)[] {
  return [
    excelDate(row.work_date),
    `${row.warehouse_name} ${row.start_time.slice(0, 5)}-${row.end_time.slice(0, 5)}`,
    row.agency_name?.trim() || "天合",
    [row.chinese_name, row.full_name].map((name) => name?.trim()).filter(Boolean).join(" "),
    row.phone,
    row.gender === "M" ? "\u7537" : row.gender === "F" ? "\u5973" : "",
    excelDate(row.date_of_birth),
    row.arc_number,
    "",
    "",
    row.shuttle_bus === undefined ? "" : row.shuttle_bus ? "\u662f" : "\u5426",
    row.nationality,
    excelDate(row.permit_expiry),
    excelDate(row.arc_expiry),
    "",
    "",
    "",
    row.safety_training_completed === undefined
      ? ""
      : row.safety_training_completed
        ? "\u662f"
        : "\u5426",
    null,
    "",
  ];
}
export function buildShopeeWorkbook(
  template: Uint8Array,
  rows: ShopeeExportRow[],
): Uint8Array {
  const files = unzipSync(template);
  const sheetPath = "xl/worksheets/sheet1.xml";
  if (!files[sheetPath])
    throw new Error("Registration export template is unavailable.");
  const source = strFromU8(files[sheetPath]);
  const prefix = source.match(/<([A-Za-z][\w-]*:)?worksheet\b/)?.[1] || "";
  const rowPattern = /<(?:[\w-]+:)?row\b[^>]*>[\s\S]*?<\/(?:[\w-]+:)?row>/g;
  const templateRows = source.match(rowPattern) || [];
  const header = templateRows.find((r) => /\br="1"/.test(r));
  const example = templateRows.find((r) => /\br="2"/.test(r));
  if (!header || !example)
    throw new Error("Registration export template is incomplete.");
  const cells = (xml: string) =>
    xml.match(/<(?:[\w-]+:)?c\b[^>]*(?:\/>|>[\s\S]*?<\/(?:[\w-]+:)?c>)/g) || [];
  const headerCells = cells(header).filter((c) =>
    columns.some((col) => c.includes(`r="${col}1"`)),
  );
  if (headerCells.length !== 20)
    throw new Error("Registration template must contain all 20 columns.");
  const styles = new Map(
    cells(example).map((c) => [
      c.match(/\br="([A-Z]+)2"/)?.[1],
      c.match(/\bs="(\d+)"/)?.[1] || "0",
    ]),
  );
  const headerOpen = header
    .slice(0, header.indexOf(">") + 1)
    .replace(/\s+spans="[^"]*"/, "");
  const output = [headerOpen + headerCells.join("") + `</${prefix}row>`];
  const bodyAttributes = example
    .slice(0, example.indexOf(">"))
    .replace(/^<[^ ]+/, "")
    .replace(/\s+r="[^"]*"/, "")
    .replace(/\s+spans="[^"]*"/, "");
  rows.forEach((row, index) => {
    const number = index + 2;
    const content = shopeeCells(row)
      .map((value, i) => {
        const reference = `${columns[i]}${number}`,
          style = styles.get(columns[i]) || "0";
        if (value === null || value === "")
          return `<${prefix}c r="${reference}" s="${style}"/>`;
        return typeof value === "number"
          ? `<${prefix}c r="${reference}" s="${style}"><${prefix}v>${value}</${prefix}v></${prefix}c>`
          : `<${prefix}c r="${reference}" s="${style}" t="inlineStr"><${prefix}is><${prefix}t xml:space="preserve">${xmlText(value)}</${prefix}t></${prefix}is></${prefix}c>`;
      })
      .join("");
    output.push(
      `<${prefix}row r="${number}"${bodyAttributes}>${content}</${prefix}row>`,
    );
  });
  let result = source.replace(
    /<(?:[\w-]+:)?sheetData\b[^>]*>[\s\S]*?<\/(?:[\w-]+:)?sheetData>/,
    `<${prefix}sheetData>${output.join("")}</${prefix}sheetData>`,
  );
  result = result.replace(
    /(<(?:[\w-]+:)?dimension\b[^>]*\bref=")[^"]*(")/,
    `$1A1:T${Math.max(1, rows.length + 1)}$2`,
  );
  result = result
    .replace(/(<(?:[\w-]+:)?selection\b[^>]*\bactiveCell=")[^"]*(")/, "$1A1$2")
    .replace(/(<(?:[\w-]+:)?selection\b[^>]*\bsqref=")[^"]*(")/, "$1A1$2");
  files[sheetPath] = strToU8(result);
  return zipSync(files, { level: 6 });
}
