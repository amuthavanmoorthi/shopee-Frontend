import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { taiwanDate } from "./utils";
import {
  mergeAllowanceMonth,
  allowanceKey,
  editAllowanceEntry,
  type AllowanceEntry,
} from "./allowance-import";
export type AllowanceMonth = {
  month: string;
  entries: AllowanceEntry[];
  file_name: string;
  record_count: number;
  revision: number;
  created_at: string;
  updated_at: string;
};
const storage = (id: string) => `hive-mock-allowances:${id}`;
function mockMonths(id: string): Record<string, AllowanceMonth> {
  try {
    return JSON.parse(localStorage.getItem(storage(id)) || "{}");
  } catch {
    return {};
  }
}
export function allowanceSetupError(error: unknown) {
  const e = error as { message?: string };
  return e?.message || "Unable to load allowances.";
}
export function useAllowanceMonth(month: string) {
  const { profile } = useAuth();
  return useQuery({
    queryKey: [profile?.id, "daily-allowances", month],
    enabled: !!profile && !!month,
    staleTime: 15000,
    refetchInterval: 30000,
    queryFn: async () => {
      return mockMonths(profile!.id)[month] || null;
    },
  });
}
export function useAllowanceYear(year: number) {
  const { profile } = useAuth();
  return useQuery({
    queryKey: [profile?.id, "daily-allowance-year", year],
    enabled: !!profile,
    staleTime: 15000,
    queryFn: async () => {
      return Object.values(mockMonths(profile!.id)).filter((row) =>
        row.month.startsWith(String(year)),
      );
    },
  });
}
export function useImportAllowances() {
  const { profile } = useAuth(),
    client = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      month: string;
      entries: AllowanceEntry[];
      file: string;
    }) => {
      const months = mockMonths(profile!.id),
        old = months[args.month];
      const now = new Date().toISOString();
      const entries = mergeAllowanceMonth(
        old?.entries || null,
        args.entries.map((row) => ({
          ...row,
          source_file: args.file,
          imported_at: now,
        })),
        taiwanDate(),
      );
      const record: AllowanceMonth = {
        month: args.month,
        entries,
        file_name: args.file,
        record_count: entries.length,
        revision: (old?.revision || 0) + 1,
        created_at: old?.created_at || now,
        updated_at: now,
      };
      localStorage.setItem(
        storage(profile!.id),
        JSON.stringify({ ...months, [args.month]: record }),
      );
      return record;
    },
    onSuccess: async (record) => {
      client.setQueryData(
        [profile?.id, "daily-allowances", record.month],
        record,
      );
      await client.invalidateQueries({
        queryKey: [profile?.id, "daily-allowance-year"],
      });
    },
  });
}

export function useEditAllowanceRate() {
  const { profile } = useAuth(),
    client = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      entry: AllowanceEntry;
      basicPay: number;
      allowance: number;
      revision: number;
    }) => {
      const month = args.entry.work_date.slice(0, 7);
      if (args.entry.work_date < taiwanDate())
        throw new Error("Past allowance records cannot be edited.");
      const edited = editAllowanceEntry(
        args.entry,
        args.basicPay,
        args.allowance,
      );
      const months = mockMonths(profile!.id),
        old = months[month];
      if (!old) throw new Error("Monthly record is missing.");
      if (old.revision !== args.revision)
        throw new Error("Allowances changed. Close and reopen this rate.");
      const index = old.entries.findIndex(
        (row) => allowanceKey(row) === allowanceKey(args.entry),
      );
      if (index < 0) throw new Error("Rate no longer exists.");
      const now = new Date().toISOString(),
        entries = old.entries.map((row, i) =>
          i === index ? { ...edited, edited_at: now } : row,
        );
      const record = {
        ...old,
        entries,
        revision: old.revision + 1,
        updated_at: now,
      };
      localStorage.setItem(
        storage(profile!.id),
        JSON.stringify({ ...months, [month]: record }),
      );
      return record;
    },
    onError: async () => {
      await client.invalidateQueries({
        queryKey: [profile?.id, "daily-allowances"],
      });
    },
    onSuccess: async (record) => {
      client.setQueryData(
        [profile?.id, "daily-allowances", record.month],
        record,
      );
      await client.invalidateQueries({
        queryKey: [profile?.id, "daily-allowance-year"],
      });
    },
  });
}
