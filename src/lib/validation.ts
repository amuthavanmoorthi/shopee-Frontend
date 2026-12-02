import { z } from "zod";
import type { Table } from "./types";
import { normalizeMapUrl } from "./map-url";
export function validateRecord(table: Table, values: Record<string, unknown>) {
  const result = { ...values };
  if (table === "shifts" && "google_map_url" in result)
    result.google_map_url = normalizeMapUrl(result.google_map_url);
  for (const [key, value] of Object.entries(result)) {
    if (typeof value === "string" && key === "email" && value)
      z.email().parse(value);
    if (["taiwan_phone", "emergency_contact_phone"].includes(key) && value) {
      const digits = String(value).replace(/[\s\-()+]/g, "");
      if (!/^\d{8,16}$/.test(digits))
        throw new Error("Enter a valid phone number (8–16 digits).");
    }
    if (
      key === "arc_number" &&
      value &&
      !/^[A-Z0-9]{8,12}$/i.test(String(value))
    )
      throw new Error("ARC number must contain 8–12 letters and digits.");
    if (
      ["arc_number", "admin_code"].includes(key) &&
      table === "profiles" &&
      value === ""
    )
      result[key] = null;
    if (key === "arc_number" && value === "") result[key] = null;
    if (
      !(key === "slots_total" && value === null) &&
      [
        "slots_total",
        "total_shifts_worked",
        "total_cancellations",
        "verified_streak",
      ].includes(key) &&
      (!Number.isInteger(value) ||
        Number(value) < (key === "slots_total" ? 1 : 0))
    )
      throw new Error(`${key.replaceAll("_", " ")} must be a whole number.`);
  }
  if (table === "shifts" && result.bonuses) {
    const parsed = result.bonuses as Record<string, unknown>;
    for (const [key, value] of Object.entries(parsed)) {
      if (
        !/^([1-9]|1[0-9]|2[0-4])$/.test(key) ||
        typeof value !== "string" ||
        value.length > 50
      )
        throw new Error(
          "Bonus hours must be whole numbers from 1 to 24, with values up to 50 characters.",
        );
    }
  }
  return result;
}
