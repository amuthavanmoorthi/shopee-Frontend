import { mockShopeeExport } from "@/mocks/shopee-export";
import type { ShopeeExportRow } from "./shopee-workbook";
export function parseExportCsv(csv: string, keepEmptyRows = false): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  const text = csv.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (keepEmptyRows || row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted) throw new Error("The file has an unterminated quoted value.");
  if (cell || row.length) {
    row.push(cell);
    if (row.some(Boolean)) rows.push(row);
  }
  return rows;
}
// Mock: returns sample roster rows instead of calling a server.
export async function loadShopeeExport(args: {
  p_date: string;
  p_warehouse_id?: string;
  p_shift_id?: string;
}): Promise<ShopeeExportRow[]> {
  return mockShopeeExport(args.p_date);
}
