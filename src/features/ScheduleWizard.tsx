import { AllowanceRecommendation } from "@/components/AllowanceRecommendation";
import { WarehouseIcon } from "@/components/WarehouseIcon";
import {
  BonusTierEditor,
  bonusEditorFromRows,
  bonusPayload,
  type BonusEditorValue,
} from "@/components/BonusTierEditor";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  ChevronRight,
  Plus,
  Trash2,
  Check,
  MapPin,
  Building2,
  CalendarDays,
  Clock,
  Pencil,
  Copy,
  Bookmark,
  FileText,
  ChartNoAxesCombined,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Select } from "@/components/forms";
import { SavedSchedules } from "./SavedSchedules";
import {
  ScheduleMonthNavigation,
  ScheduleCalendarDates,
} from "@/components/ScheduleCalendar";
import { useScheduleRows } from "@/lib/use-schedule-rows";
import { WarehouseMapLink } from "@/components/WarehouseMapLink";
import { ErrorState, Loading } from "@/components/feedback";
import { useAuth } from "@/lib/auth";
import { useSave } from "@/lib/data";
import { taiwanDate } from "@/lib/utils";
import {
  deadlineAtTime,
  deadlineDate,
  deadlineTime,
  formatDeadline,
  copyDeadlineByDays,
} from "@/lib/registration-deadline";
import { normalizeMapUrl, safeGoogleMapUrl } from "@/lib/map-url";
import type { Shift } from "@/lib/types";
type Warehouse = {
  id: string;
  name: string;
  google_map_url: string;
  location: string;
  address: string;
  instructions: string;
};
type Draft = {
  schedule_group: string;
  source_id?: string;
  warehouse_id?: string;
  warehouse_name: string;
  warehouse_location: string;
  warehouse_address: string;
  google_map_url: string;
  title: string;
  start_time: string;
  end_time: string;
  hourly_rate: number | null;
  slots_total: number | null;
  booking_deadline: string | null;
  bonuses: Record<string, string>;
  bonus_notes: string;
  notes: string;
};
const stages = [
  "Dates",
  "Warehouses & shifts",
  "Deadline",
  "Bonuses",
  "Review & publish",
];
function fromShift(s: Shift): Draft {
  return {
    ...s,
    schedule_group: s.schedule_group || crypto.randomUUID(),
    source_id: s.id,
    warehouse_id: s.warehouse_id || undefined,
    start_time: s.start_time.slice(0, 5),
    end_time: s.end_time.slice(0, 5),
    hourly_rate: s.hourly_rate || null,
  };
}
function blank(w: Warehouse): Draft {
  return {
    schedule_group: crypto.randomUUID(),
    warehouse_id: w.id,
    warehouse_name: w.name,
    warehouse_location: w.location,
    warehouse_address: w.address,
    google_map_url: w.google_map_url,
    title: "08:00 - 17:00",
    start_time: "08:00",
    end_time: "17:00",
    hourly_rate: null,
    slots_total: null,
    booking_deadline: null,
    bonuses: {},
    bonus_notes: "",
    notes: w.instructions,
  };
}
function shiftFingerprint(row: Draft) {
  return JSON.stringify([
    row.warehouse_name,
    row.title,
    row.start_time,
    row.end_time,
    row.hourly_rate || 0,
    row.slots_total,
    row.booking_deadline,
    Object.entries(row.bonuses).sort(),
    row.bonus_notes,
    row.notes,
  ]);
}
export function ScheduleWizard() {
  const { profile } = useAuth(),
    client = useQueryClient(),
    mockSave = useSave("shifts");
  const [restored] = useState(() => {
    try {
      const current = JSON.parse(
        sessionStorage.getItem(`schedule-daily:${profile?.id}`) || "null",
      );
      if (current) return current;
      const old = JSON.parse(
        sessionStorage.getItem(`schedule-editor:${profile?.id}`) || "null",
      );
      if (
        Array.isArray(old?.rows) &&
        Array.isArray(old?.dates) &&
        old.rows.length
      ) {
        // The former editor applied one configuration to all selected dates.
        // Keep that explicitly saved configuration when migrating its cache.
        return {
          dates: old.dates,
          step: Math.min(old.step || 0, 4),
          reached: Math.min(old.step || 0, 4),
          daily: Object.fromEntries(
            old.dates.map((d: string) => [d, old.rows]),
          ),
        };
      }
      return null;
    } catch {
      return null;
    }
  });
  const [step, setStep] = useState<number>(restored?.step || 0),
    [reached, setReached] = useState<number>(restored?.reached || 0),
    [dates, setDates] = useState<string[]>(restored?.dates || [taiwanDate(1)]),
    [month, setMonth] = useState(taiwanDate(1).slice(0, 7)),
    [daily, setDaily] = useState<Record<string, Draft[]>>(
      restored?.daily || {},
    ),
    [activeDate, setActiveDate] = useState(
      restored?.dates?.[0] || taiwanDate(1),
    ),
    [error, setError] = useState(""),
    [success, setSuccess] = useState<"draft" | "published" | null>(null);
  const [saveAllConfirm, setSaveAllConfirm] = useState(false);
  const [blockedWarehouseShifts, setBlockedWarehouseShifts] = useState<Shift[]>(
    [],
  );
  const [warehouseDelete, setWarehouseDelete] = useState<Warehouse | null>(
    null,
  );
  const visibilityKey = `hive-warehouse-days:${profile?.id || "unknown"}`;
  const [removedByDate, setRemovedByDate] = useState<Record<string, string[]>>(
    () => {
      try {
        const value = JSON.parse(localStorage.getItem(visibilityKey) || "{}");
        return Object.fromEntries(
          Object.entries(value).filter(
            ([date, ids]) =>
              /^\d{4}-\d{2}-\d{2}$/.test(date) &&
              Array.isArray(ids) &&
              ids.every((id) => typeof id === "string"),
          ),
        ) as Record<string, string[]>;
      } catch {
        return {};
      }
    },
  );
  const effectiveDate = Object.keys(removedByDate)
    .filter((date) => date <= activeDate)
    .sort()
    .at(-1);
  const deletedWarehouseIds = effectiveDate ? removedByDate[effectiveDate] : [];
  function updateRemoved(ids: string[]) {
    const added = ids.filter((id) => !deletedWarehouseIds.includes(id));
    const restored = deletedWarehouseIds.filter((id) => !ids.includes(id));
    const next = Object.fromEntries(
      Object.entries(removedByDate).map(([date, previous]) => [
        date,
        date >= activeDate
          ? [
              ...new Set([
                ...previous.filter((id) => !restored.includes(id)),
                ...added,
              ]),
            ]
          : previous,
      ]),
    );
    next[activeDate] = ids;
    localStorage.setItem(visibilityKey, JSON.stringify(next));
    setRemovedByDate(next);
  }
  const [warehouseEditor, setWarehouseEditor] =
      useState<Partial<Warehouse> | null>(null),
    [warehouseError, setWarehouseError] = useState(""),
    [warehouseBusy, setWarehouseBusy] = useState(false),
    [localWarehouses, setLocalWarehouses] = useState<Warehouse[]>([]);
  const [scope, setScope] = useState("day"),
    [scopeWarehouse, setScopeWarehouse] = useState(""),
    [scopeIds, setScopeIds] = useState<string[]>([]),
    [deadline, setDeadline] = useState(""),
    [closingTime, setClosingTime] = useState("23:59");
  const [bonusEditors, setBonusEditors] = useState<
    Record<string, BonusEditorValue>
  >(restored?.bonusEditors || {});
  const [view, setView] = useState<"calendar" | "saved" | "drafts">("calendar");
  const [pendingSavedEdit, setPendingSavedEdit] = useState<{
    shift: Shift;
    focus: boolean;
  } | null>(null);
  const [editingGroup, setEditingGroup] = useState("");
  const [savedShiftSnapshots, setSavedShiftSnapshots] = useState<
    Record<string, string>
  >({});
  const [lastSaved, setLastSaved] = useState({
    dates: [] as string[],
    shifts: 0,
  });
  const [copyOpen, setCopyOpen] = useState(false),
    [copyTarget, setCopyTarget] = useState(""),
    [copyConfirmed, setCopyConfirmed] = useState(false);
  const saved = useScheduleRows();
  const savedRows = saved.data || [];
  const warehouseOrder = useRef(new Map<string, number>());
  const warehouseList: Warehouse[] = [
    ...new Map(
      [
        ...savedRows.map((s) => ({
          id: s.warehouse_id || s.warehouse_name,
          name: s.warehouse_name,
          google_map_url: s.google_map_url,
          location: s.warehouse_location,
          address: s.warehouse_address,
          instructions: s.notes,
        })),
        ...localWarehouses,
      ].map((w) => [w.id, w]),
    ).values(),
  ];
  for (const warehouse of warehouseList) {
    if (!warehouseOrder.current.has(warehouse.id))
      warehouseOrder.current.set(warehouse.id, warehouseOrder.current.size);
  }
  const warehouses = warehouseList
    .filter(
      (w) =>
        !deletedWarehouseIds.includes(w.id) ||
        [
          ...(daily[activeDate] || []),
          ...savedRows.filter((row) => row.shift_date === activeDate),
        ].some((row) =>
          row.warehouse_id
            ? row.warehouse_id === w.id
            : row.warehouse_name === w.name,
        ),
    )
    .sort(
      (a, b) =>
        warehouseOrder.current.get(a.id)! - warehouseOrder.current.get(b.id)!,
    );
  const rows = daily[activeDate] || [];
  function persistedShift(row: Draft, date: string) {
    return savedRows.find(
      (s) =>
        s.shift_date === date &&
        (s.id === row.source_id || s.schedule_group === row.schedule_group),
    );
  }
  function shiftIsSaved(row: Draft, date: string) {
    const old = persistedShift(row, date);
    const snapshot =
      savedShiftSnapshots[`${date}:${row.schedule_group}`] ||
      (old ? shiftFingerprint(fromShift(old)) : null);
    return snapshot === shiftFingerprint(row);
  }
  useEffect(() => {
    setEditingGroup((current) =>
      rows.some((row) => row.schedule_group === current) ? current : "",
    );
  }, [activeDate, rows.length]);
  useEffect(() => {
    if (step !== 1 || !editingGroup) return;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(`shift-editor-${editingGroup}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [step, activeDate, editingGroup]);
  function addShift(w: Warehouse) {
    if (deletedWarehouseIds.includes(w.id)) {
      setError(
        "This warehouse was removed. Choose an active warehouse for new shifts.",
      );
      return;
    }
    if (saveShift.isPending || save.isPending || saveDay.isPending) return;
    const editing = rows.find((r) => !shiftIsSaved(r, activeDate));
    if (editing && !shiftIsSaved(editing, activeDate)) {
      setEditingGroup(editing.schedule_group);
      setError("Save the current shift before adding another shift.");
      return;
    }
    setError("");
    const entry = blank(w);
    setDaily((prev) => ({
      ...prev,
      [activeDate]: [...(prev[activeDate] || []), entry],
    }));

    setEditingGroup(entry.schedule_group);
  }
  function duplicateShift(row: Draft) {
    if (deletedWarehouseIds.includes(row.warehouse_id || row.warehouse_name)) {
      setError(
        "This warehouse was removed. Choose an active warehouse for new shifts.",
      );
      return;
    }
    if (saveShift.isPending || save.isPending || saveDay.isPending) return;
    const unsaved = rows.find((r) => !shiftIsSaved(r, activeDate));
    if (unsaved) {
      setEditingGroup(unsaved.schedule_group);
      setError("Save the current shift before duplicating another shift.");
      return;
    }
    const copy: Draft = {
      ...blank({
        id: row.warehouse_id || row.warehouse_name,
        name: row.warehouse_name,
        location: row.warehouse_location,
        address: row.warehouse_address,
        google_map_url: row.google_map_url,
        instructions: row.notes,
      }),
      title: `${row.start_time} - ${row.end_time}`,
      start_time: row.start_time,
      end_time: row.end_time,
      hourly_rate: row.hourly_rate,
      slots_total: row.slots_total,
      booking_deadline: row.booking_deadline,
      bonuses: { ...row.bonuses },
      bonus_notes: row.bonus_notes,
    };
    setDaily((prev) => ({
      ...prev,
      [activeDate]: (prev[activeDate] || []).flatMap((r) =>
        r.schedule_group === row.schedule_group ? [r, copy] : [r],
      ),
    }));
    setEditingGroup(copy.schedule_group);
    setError("");
  }
  function editSaved(shift: Shift, focus = false, replace = false) {
    const cached = daily[shift.shift_date];
    if (!replace && !success && cached && dates.includes(shift.shift_date)) {
      setActiveDate(shift.shift_date);

      setEditingGroup(
        focus
          ? cached.find((r) => r.source_id === shift.id)?.schedule_group || ""
          : "",
      );
      setView("calendar");
      setReached(4);
      go(focus ? 1 : shift.publication_status === "draft" ? 4 : 1);
      return;
    }
    if (
      !replace &&
      !success &&
      step > 0 &&
      Object.values(daily).some((entries) => entries.length)
    ) {
      setPendingSavedEdit({ shift, focus });
      return;
    }
    setDates([shift.shift_date]);
    setActiveDate(shift.shift_date);
    const entries = savedRows
      .filter((s) => s.shift_date === shift.shift_date)
      .map(fromShift);
    setDaily({ [shift.shift_date]: entries });

    setEditingGroup(
      focus
        ? entries.find((r) => r.source_id === shift.id)?.schedule_group || ""
        : "",
    );
    setSuccess(null);
    setView("calendar");
    setReached(4);
    go(focus ? 1 : shift.publication_status === "draft" ? 4 : 1);
  }
  useEffect(() => {
    try {
      if (success) sessionStorage.removeItem(`schedule-daily:${profile?.id}`);
      else
        sessionStorage.setItem(
          `schedule-daily:${profile?.id}`,
          JSON.stringify({ step, reached, dates, daily, bonusEditors }),
        );
    } catch {}
  }, [profile?.id, step, reached, dates, daily, bonusEditors, success]);
  function go(next: number) {
    setError("");
    setStep(next);
    setReached((n) => Math.max(n, next));
    requestAnimationFrame(() =>
      document
        .getElementById("schedule-stage")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }
  function editFromReview(date: string, row: Draft, stage: number) {
    setActiveDate(date);

    setEditingGroup(row.schedule_group);
    setScope("shift");
    setScopeWarehouse(row.warehouse_name);
    setScopeIds([row.schedule_group]);
    go(stage);
  }
  function initialize() {
    if (!dates.length) {
      setError("Choose at least one date.");
      return;
    }
    setDaily((previous) => {
      const next = { ...previous };
      for (const d of dates)
        if (!next[d]) {
          const existing = savedRows.filter((s) => s.shift_date === d);
          next[d] = existing.map(fromShift);
        }
      return next;
    });
    setActiveDate(dates[0]);
    setSuccess(null);
    go(1);
  }
  function patch(group: string, value: Partial<Draft>) {
    setDaily((prev) => ({
      ...prev,
      [activeDate]: (prev[activeDate] || []).map((r) =>
        r.schedule_group === group
          ? {
              ...r,
              ...value,
              title: `${value.start_time ?? r.start_time} - ${value.end_time ?? r.end_time}`,
            }
          : r,
      ),
    }));
  }
  function targeted(r: Draft) {
    return (
      scope === "day" ||
      (scope === "warehouse" && r.warehouse_name === scopeWarehouse) ||
      (scope === "shift" && scopeIds.includes(r.schedule_group))
    );
  }
  function apply(value: Partial<Draft>) {
    if (!rows.some(targeted)) {
      setError("Select a warehouse or shift.");
      return;
    }
    setDaily((prev) => ({
      ...prev,
      [activeDate]: prev[activeDate].map((r) =>
        targeted(r) ? { ...r, ...value } : r,
      ),
    }));
    setError("");
  }
  const bonusTargets = rows.filter(targeted);
  const sharedDeadline =
    bonusTargets.length &&
    bonusTargets.every(
      (r) => r.booking_deadline === bonusTargets[0].booking_deadline,
    )
      ? bonusTargets[0].booking_deadline
      : null;
  useEffect(() => {
    if (step === 2) {
      setDeadline(sharedDeadline ? deadlineDate(sharedDeadline) : "");
      setClosingTime(sharedDeadline ? deadlineTime(sharedDeadline) : "23:59");
    }
  }, [
    step,
    activeDate,
    scope,
    scopeWarehouse,
    scopeIds.join(","),
    sharedDeadline,
  ]);
  const bonusEditorKey = JSON.stringify([
    activeDate,
    scope,
    scopeWarehouse,
    [...scopeIds].sort(),
  ]);
  const bonusEditor =
    bonusEditors[bonusEditorKey] || bonusEditorFromRows(bonusTargets);
  const mixedBonuses =
    bonusTargets.length > 1 &&
    bonusTargets.some(
      (r) =>
        JSON.stringify(Object.entries(r.bonuses).sort()) !==
          JSON.stringify(Object.entries(bonusTargets[0].bonuses).sort()) ||
        r.bonus_notes !== bonusTargets[0].bonus_notes,
    );
  function validate(
    publish = false,
    checkDeadlines = false,
    selectedDates = dates,
  ) {
    for (const d of selectedDates) {
      const entries = daily[d] || [];
      if (!entries.length)
        throw new Error(`Add a warehouse and shift for ${d}.`);
      for (const r of entries) {
        if (
          checkDeadlines &&
          r.booking_deadline &&
          deadlineDate(r.booking_deadline) > d
        ) {
          throw new Error(`${d}: deadline must be on or before the work date.`);
        }
        if (r.start_time === r.end_time || !r.start_time || !r.end_time)
          throw new Error(`${d}: choose different start and end times.`);
        if (
          r.slots_total !== null &&
          (!Number.isInteger(r.slots_total) || r.slots_total < 1)
        )
          throw new Error(
            `${d}: capacity must be a positive whole number or blank.`,
          );
        if (publish && (!r.hourly_rate || r.hourly_rate <= 0))
          throw new Error(`${d}: enter the hourly rate before publishing.`);
        if (publish && !r.booking_deadline)
          throw new Error(`${d}: set a registration deadline.`);
      }
    }
  }
  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      validate(publish, true);
      for (const d of dates)
        for (const row of daily[d]) {
          const old = savedRows.find(
            (s) =>
              s.shift_date === d && s.schedule_group === row.schedule_group,
          );
          await mockSave.mutateAsync({
            id: old?.id,
            values: {
              ...row,
              title: `${row.start_time} - ${row.end_time}`,
              shift_date: d,
              hourly_rate: row.hourly_rate || 0,
              publication_status: publish ? "published" : "draft",
              reserved_count: old?.reserved_count || 0,
              status: "Open",
            },
          });
        }
    },
    onSuccess: async (_data, publish) => {
      setLastSaved({
        dates: [...dates],
        shifts: dates.reduce((n, d) => n + (daily[d]?.length || 0), 0),
      });
      setSuccess(publish ? "published" : "draft");
      setDaily({});
      await client.invalidateQueries({ queryKey: [profile?.id] });
      toast.success(publish ? "Schedule published." : "Draft saved.");
    },
    onError: (e) => setError(e.message),
  });
  const saveShift = useMutation({
    mutationFn: async ({ row, date }: { row: Draft; date: string }) => {
      if (!row.start_time || !row.end_time || row.start_time === row.end_time)
        throw new Error("Choose different start and end times.");
      if (!row.hourly_rate || row.hourly_rate <= 0)
        throw new Error(
          "Enter a positive hourly rate before saving this shift.",
        );
      if (
        row.slots_total !== null &&
        (!Number.isInteger(row.slots_total) || row.slots_total < 1)
      )
        throw new Error("Capacity must be a positive whole number or blank.");
      if (row.booking_deadline && deadlineDate(row.booking_deadline) > date)
        throw new Error("Deadline must be on or before the work date.");
      const old = persistedShift(row, date);
      const published = !!old && old.publication_status !== "draft";
      if (published && !row.booking_deadline)
        throw new Error("Set a deadline before updating this published shift.");
      await mockSave.mutateAsync({
        id: old?.id,
        values: {
          ...row,
          title: `${row.start_time} - ${row.end_time}`,
          shift_date: date,
          publication_status: published ? "published" : "draft",
          reserved_count: old?.reserved_count || 0,
          status: old?.status || "Open",
        },
      });
    },
    onSuccess: async (_data, { row, date }) => {
      setSavedShiftSnapshots((prev) => ({
        ...prev,
        [`${date}:${row.schedule_group}`]: shiftFingerprint(row),
      }));
      if (date === activeDate && editingGroup === row.schedule_group)
        setEditingGroup("");
      setError("");
      toast.success("Shift saved");
      await client.invalidateQueries({ queryKey: [profile?.id, "shifts"] });
    },
    onError: (e) => setError(e.message),
  });
  const saveDay = useMutation({
    mutationFn: async ({
      date,
      entries,
    }: {
      date: string;
      entries: Draft[];
    }) => {
      validate(false, true, [date]);
      const existing = savedRows.filter((row) => row.shift_date === date);
      const removed = existing.filter(
        (old) =>
          !entries.some(
            (row) =>
              row.source_id === old.id ||
              row.schedule_group === old.schedule_group,
          ),
      );
      if (removed.some((row) => row.reserved_count > 0))
        throw new Error("Shifts with registration history cannot be removed.");
      for (const old of removed)
        await mockSave.mutateAsync({ id: old.id, remove: true });
      for (const row of entries) {
        const old = existing.find(
          (old) =>
            old.id === row.source_id ||
            old.schedule_group === row.schedule_group,
        );
        await mockSave.mutateAsync({
          id: old?.id,
          values: {
            ...row,
            title: `${row.start_time} - ${row.end_time}`,
            shift_date: date,
            hourly_rate: row.hourly_rate || 0,
            publication_status: "draft",
            reserved_count: old?.reserved_count || 0,
            status: old?.status || "Open",
          },
        });
      }
    },
    onSuccess: async (_data, { date, entries }) => {
      setSavedShiftSnapshots((prev) => ({
        ...prev,
        ...Object.fromEntries(
          entries.map((row) => [
            `${date}:${row.schedule_group}`,
            shiftFingerprint(row),
          ]),
        ),
      }));
      setEditingGroup("");
      setSaveAllConfirm(false);
      setError("");
      await client.invalidateQueries({ queryKey: [profile?.id, "shifts"] });
      toast.success(
        `All ${entries.length} shifts for ${date} saved as drafts.`,
      );
    },
    onError: (e) => {
      setSaveAllConfirm(false);
      setError(e.message);
    },
  });
  async function deleteWarehouse() {
    const w = warehouseDelete;
    if (!w) return;
    setWarehouseBusy(true);
    setWarehouseError("");
    setBlockedWarehouseShifts([]);
    try {
      const matches = (row: Draft | Shift) =>
        row.warehouse_id
          ? row.warehouse_id === w.id
          : row.warehouse_name.trim().toLowerCase() ===
            w.name.trim().toLowerCase();
      if ((daily[activeDate] || []).some(matches))
        throw new Error(
          `Remove the shifts for ${activeDate} first. Shifts on other dates do not prevent removal.`,
        );
      const persisted: Shift[] = savedRows.filter(
        (row) => row.shift_date === activeDate && matches(row),
      );
      if (persisted.length) {
        setBlockedWarehouseShifts(persisted);
        const times = persisted
          .slice(0, 6)
          .map(
            (row) =>
              `${row.start_time.slice(0, 5)}-${row.end_time.slice(0, 5)} (${row.publication_status || "published"})`,
          )
          .join(", ");
        throw new Error(
          `${w.name} still has ${persisted.length} saved shift(s) on ${activeDate}: ${times}${persisted.length > 6 ? ", ..." : ""}. Removing a shift from the editor does not remove its saved record until the date setup is saved.`,
        );
      }
      updateRemoved([...deletedWarehouseIds, w.id]);
      setWarehouseDelete(null);
      setWarehouseEditor(null);
      await client.invalidateQueries({ queryKey: [profile?.id] });
      toast.success(
        `Warehouse removed from ${activeDate} onward. Past dates are unchanged.`,
      );
    } catch (e) {
      setWarehouseError(e instanceof Error ? e.message : String(e));
    } finally {
      setWarehouseBusy(false);
    }
  }
  async function saveWarehouse() {
    setWarehouseBusy(true);
    setWarehouseError("");
    try {
      const w = warehouseEditor!;
      if (!w.name?.trim()) throw new Error("Enter a warehouse name.");
      const map = normalizeMapUrl(w.google_map_url);
      if (map && !safeGoogleMapUrl(map))
        throw new Error("Paste a valid HTTPS Google Maps sharing link.");
      const values = {
        name: w.name.trim().replace(/^./u, (letter) => letter.toUpperCase()),
        google_map_url: map,
        location: w.location || "",
        address: w.address || "",
        instructions: w.instructions || "",
      };
      setLocalWarehouses((prev) => [
        ...prev.filter((x) => x.id !== w.id),
        { ...values, id: w.id || crypto.randomUUID() },
      ]);
      setDaily((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([d, rs]) => [
            d,
            rs.map((r) =>
              w.id &&
              (r.warehouse_id === w.id ||
                r.warehouse_name ===
                  warehouses.find((item) => item.id === w.id)?.name)
                ? {
                    ...r,
                    warehouse_name: values.name,
                    google_map_url: map,
                    warehouse_location: values.location,
                    warehouse_address: values.address,
                  }
                : r,
            ),
          ]),
        ),
      );
      setWarehouseEditor(null);
    } catch (e) {
      setWarehouseError(e instanceof Error ? e.message : String(e));
    } finally {
      setWarehouseBusy(false);
    }
  }
  const allRows = dates.flatMap((date) =>
    (daily[date] || []).map((r) => ({ ...r, date })),
  );
  let publishIssue = "";
  try {
    validate(true, true);
  } catch (e) {
    publishIssue = (e as Error).message;
  }
  const summary =
    step === 0
      ? `${dates.length} selected date(s)`
      : step === 1
        ? `${allRows.length} dated shifts`
        : step === 2
          ? "Registration deadlines configured"
          : step === 3
            ? "Daily bonuses configured"
            : "Ready to review";

  return (
    <div className="schedule-workspace space-y-5">
      <div className="schedule-hero flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="admin-page-title">
            Create <span>Shifts &amp; Registrations</span>
          </h1>
          <p className="schedule-hero-description admin-page-description">
            Manage shifts, register employees and track schedules.
          </p>
        </div>
        <div className="schedule-view-tabs flex gap-2">
          <Button
            variant={view === "calendar" ? "default" : "outline"}
            onClick={() => {
              setView("calendar");
              setSuccess(null);
              go(0);
            }}
          >
            <CalendarDays size={15} /> Calendar
          </Button>
          <Button
            variant={view === "saved" ? "default" : "outline"}
            onClick={() => setView("saved")}
          >
            <Bookmark size={17} /> Saved shifts
          </Button>
          <Button
            variant={view === "drafts" ? "default" : "outline"}
            onClick={() => setView("drafts")}
          >
            <FileText size={17} /> Drafts
          </Button>
          {view === "calendar" && step > 0 && !success && (
            <Button
              variant="outline"
              disabled={save.isPending || saveShift.isPending}
              onClick={() => save.mutate(false)}
            >
              Save draft
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/admin/registration-analytics">
              <ChartNoAxesCombined size={17} /> Response analytics
            </Link>
          </Button>
        </div>
      </div>
      {view === "calendar" && (
        <>
          {success ? (
            <Card className="schedule-success p-7 text-center">
              <Check className="mx-auto text-emerald-600" />
              <h2 className="my-3 text-xl font-semibold">
                {success === "published"
                  ? "Work schedules published"
                  : "Draft saved"}
              </h2>
              <p>
                {lastSaved.dates.join(", ")} · {lastSaved.shifts} shifts
              </p>
              <p className="text-sm">
                {success === "published"
                  ? "Published. Workers can register for eligible shifts."
                  : "Saved as draft. Review and publish it below when ready."}
              </p>
              <Button
                className="mt-4"
                onClick={() => {
                  setSuccess(null);
                  go(0);
                }}
              >
                Go to calendar
              </Button>
              <Button
                className="mt-4 ml-2"
                variant="outline"
                onClick={() => setView("saved")}
              >
                View saved dates
              </Button>
            </Card>
          ) : (
            <>
              <nav
                className="schedule-progress schedule-chevron-progress"
                aria-label="Schedule progress"
              >
                {stages.map((s, i) => (
                  <Button
                    key={s}
                    aria-label={`${i + 1}. ${s}`}
                    size="sm"
                    variant={step === i ? "default" : "outline"}
                    disabled={i > reached}
                    aria-current={step === i ? "step" : undefined}
                    onClick={() => go(i)}
                  >
                    <span
                      className={`schedule-step-number ${i < step ? "is-complete" : ""}`}
                      aria-hidden="true"
                    >
                      {i < step ? <Check size={15} /> : i + 1}
                    </span>
                    <span>{s}</span>
                  </Button>
                ))}
              </nav>
              {step > 0 && (
                <div className="schedule-date-controls">
                  <Button
                    variant="outline"
                    onClick={() => go(0)}
                    aria-label="Edit selected dates"
                  >
                    <CalendarDays size={19} />
                    <span>{activeDate || dates.join(", ")}</span>
                    <span className="text-primary">Edit</span>
                  </Button>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              {saved.error && (
                <ErrorState error={saved.error} retry={saved.refetch} />
              )}
              <section
                id="schedule-stage"
                className="scroll-mt-4"
                aria-label={stages[step]}
              >
                {step === 0 ? (
                  <Card className="schedule-calendar p-5">
                    <ScheduleMonthNavigation
                      month={month}
                      onChange={setMonth}
                    />
                    <div className="schedule-calendar-layout">
                      <ScheduleCalendarDates
                        month={month}
                        rows={savedRows}
                        selectedDates={dates}
                        disablePast
                        onSelect={(date) =>
                          setDates((prev) =>
                            prev.includes(date)
                              ? prev.filter((d) => d !== date)
                              : [...prev, date].sort(),
                          )
                        }
                      />
                      <aside className="schedule-calendar-summary">
                        <CalendarDays size={26} />
                        <h3>
                          {dates.length} selected date
                          {dates.length === 1 ? "" : "s"}
                        </h3>
                        <p>
                          Configure warehouses, shifts and registration settings
                          for each work date.
                        </p>
                        <div className="schedule-selected-dates">
                          {dates.map((date) => {
                            const entries = savedRows.filter(
                              (s) => s.shift_date === date,
                            );
                            return (
                              <div key={date}>
                                <strong>
                                  {new Date(
                                    date + "T12:00:00Z",
                                  ).toLocaleDateString("en", {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    timeZone: "Asia/Taipei",
                                  })}
                                </strong>
                                <span>
                                  {
                                    new Set(
                                      entries.map((s) => s.warehouse_name),
                                    ).size
                                  }{" "}
                                  warehouses · {entries.length} saved shifts
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p>
                          Each date keeps its own pay, capacity, bonuses and
                          deadline.
                        </p>
                      </aside>
                    </div>
                    <div className="mt-5 flex justify-end">
                      <Button disabled={saved.isPending} onClick={initialize}>
                        Configure selected dates <ChevronRight size={15} />
                      </Button>
                    </div>
                  </Card>
                ) : (
                  <>
                    <div className="mb-4 flex flex-wrap gap-2">
                      {dates.length > 1 &&
                        dates.map((d) => (
                          <Button
                            key={d}
                            size="sm"
                            variant={activeDate === d ? "default" : "outline"}
                            onClick={() => {
                              setActiveDate(d);
                              setScope("day");
                              setError("");
                            }}
                          >
                            {d}
                          </Button>
                        ))}
                      {rows.length > 0 && step < 4 && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCopyTarget("");
                            setCopyConfirmed(false);
                            setCopyOpen(true);
                          }}
                        >
                          Copy this day's setup
                        </Button>
                      )}
                    </div>
                    {step === 1 ? (
                      <div className="schedule-inline-warehouses">
                        <div className="schedule-panel-heading schedule-warehouse-toolbar">
                          <h2 className="font-semibold">
                            <WarehouseIcon size={36} /> Warehouses &amp; shifts{" "}
                            <span className="text-muted-foreground">
                              - {activeDate}
                            </span>
                          </h2>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              disabled={
                                saveDay.isPending ||
                                saveShift.isPending ||
                                save.isPending ||
                                !rows.length
                              }
                              onClick={() => {
                                if (
                                  savedRows.some(
                                    (row) =>
                                      row.shift_date === activeDate &&
                                      row.publication_status !== "draft",
                                  )
                                )
                                  setSaveAllConfirm(true);
                                else
                                  saveDay.mutate({
                                    date: activeDate,
                                    entries: rows,
                                  });
                              }}
                            >
                              <Check size={16} />
                              {saveDay.isPending ? "Saving day..." : "Save all"}
                            </Button>
                            {deletedWarehouseIds.length > 0 && (
                              <Button
                                variant="outline"
                                onClick={() => updateRemoved([])}
                              >
                                Show removed warehouses (
                                {deletedWarehouseIds.length})
                              </Button>
                            )}
                            <Button
                              onClick={() =>
                                setWarehouseEditor({
                                  name: "",
                                  google_map_url: "",
                                  location: "",
                                  address: "",
                                  instructions: "",
                                })
                              }
                            >
                              <Plus size={15} /> Add warehouse
                            </Button>
                          </div>
                        </div>
                        <div
                          className="schedule-warehouse-scroll"
                          role="region"
                          aria-label="Warehouses and shifts"
                          tabIndex={0}
                        >
                          {warehouses.map((w) => {
                            const warehouseRows = rows.filter((r) =>
                              r.warehouse_id
                                ? r.warehouse_id === w.id
                                : r.warehouse_name.trim().toLowerCase() ===
                                  w.name.trim().toLowerCase(),
                            );
                            return (
                              <section
                                key={w.id}
                                style={{ order: warehouses.indexOf(w) }}
                                aria-label={`Warehouse ${w.name}`}
                                className="schedule-warehouse-tile schedule-warehouse-section rounded-xl border bg-card p-5"
                              >
                                <header className="schedule-panel-heading">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <WarehouseIcon size={36} />
                                    <div>
                                      <h2
                                        className="font-semibold"
                                        data-no-translate
                                      >
                                        {w.name}
                                      </h2>
                                      <p>
                                        {warehouseRows.length} shift
                                        {warehouseRows.length === 1 ? "" : "s"}
                                        {w.location ? ` - ${w.location}` : ""}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="schedule-warehouse-actions">
                                    <div className="schedule-warehouse-map-slot">
                                      {w.google_map_url && (
                                        <WarehouseMapLink
                                          url={w.google_map_url}
                                        />
                                      )}
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setWarehouseEditor(w)}
                                    >
                                      Edit warehouse
                                    </Button>
                                    <Button
                                      size="sm"
                                      onClick={() => addShift(w)}
                                    >
                                      <Plus size={14} /> Add shift
                                    </Button>
                                  </div>
                                </header>
                                <div className="schedule-inline-shifts">
                                  {warehouseRows.map((r) => (
                                    <Card
                                      key={r.schedule_group}
                                      id={`shift-editor-${r.schedule_group}`}
                                      className="schedule-shift-edit-card p-5"
                                    >
                                      <div className="schedule-shift-summary">
                                        <button
                                          className="schedule-shift-disclosure"
                                          aria-expanded={
                                            editingGroup === r.schedule_group
                                          }
                                          onClick={() =>
                                            setEditingGroup(
                                              editingGroup === r.schedule_group
                                                ? ""
                                                : r.schedule_group,
                                            )
                                          }
                                        >
                                          <Clock size={18} />
                                          <span>
                                            <strong>
                                              {r.start_time} - {r.end_time}
                                            </strong>
                                            <small>
                                              NT$ {r.hourly_rate ?? "Not set"}
                                              /hr / Capacity{" "}
                                              {r.slots_total ?? "ND"}
                                              {r.end_time <= r.start_time
                                                ? " - Ends next day"
                                                : ""}
                                            </small>
                                          </span>
                                        </button>
                                        <div className="schedule-shift-action-row">
                                          <p
                                            role="status"
                                            className={`schedule-shift-status ${shiftIsSaved(r, activeDate) ? "is-saved" : "is-unsaved"}`}
                                          >
                                            {shiftIsSaved(r, activeDate)
                                              ? `Saved · ${savedRows.find((s) => s.id === r.source_id)?.publication_status === "published" ? "Published" : "Draft"}`
                                              : "Unsaved changes - click Save shift"}
                                          </p>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={`Edit shift ${r.start_time} - ${r.end_time} in ${r.warehouse_name}`}
                                            aria-expanded={
                                              editingGroup === r.schedule_group
                                            }
                                            onClick={() =>
                                              setEditingGroup(
                                                editingGroup ===
                                                  r.schedule_group
                                                  ? ""
                                                  : r.schedule_group,
                                              )
                                            }
                                          >
                                            <Pencil size={15} />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={`Duplicate shift ${r.start_time} - ${r.end_time} in ${r.warehouse_name}`}
                                            disabled={
                                              saveShift.isPending ||
                                              save.isPending
                                            }
                                            onClick={() => duplicateShift(r)}
                                          >
                                            <Copy size={16} />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            aria-label={`Remove ${r.title}`}
                                            onClick={() =>
                                              setDaily((prev) => ({
                                                ...prev,
                                                [activeDate]: prev[
                                                  activeDate
                                                ].filter(
                                                  (x) =>
                                                    x.schedule_group !==
                                                    r.schedule_group,
                                                ),
                                              }))
                                            }
                                          >
                                            <Trash2 size={15} />
                                          </Button>
                                        </div>
                                      </div>
                                      <div
                                        hidden={
                                          editingGroup !== r.schedule_group
                                        }
                                      >
                                        <fieldset
                                          disabled={
                                            saveShift.isPending ||
                                            save.isPending
                                          }
                                          className="grid gap-4 sm:grid-cols-2"
                                        >
                                          <AllowanceRecommendation
                                            key={`${activeDate}:${r.warehouse_id || r.warehouse_name}:${r.start_time}:${r.end_time}`}
                                            date={activeDate}
                                            warehouseId={r.warehouse_id}
                                            warehouseName={r.warehouse_name}
                                            start={r.start_time}
                                            end={r.end_time}
                                            hourlyRate={r.hourly_rate}
                                            onUse={(suggestion) =>
                                              patch(r.schedule_group, {
                                                start_time:
                                                  suggestion.start_time,
                                                end_time: suggestion.end_time,
                                                ...(suggestion.hourly_rate !==
                                                null
                                                  ? {
                                                      hourly_rate:
                                                        suggestion.hourly_rate,
                                                    }
                                                  : {}),
                                              })
                                            }
                                          />
                                          <label className="text-xs">
                                            Start time
                                            <Input
                                              aria-label="Start time"
                                              type="time"
                                              value={r.start_time}
                                              onChange={(e) =>
                                                patch(r.schedule_group, {
                                                  start_time: e.target.value,
                                                })
                                              }
                                            />
                                          </label>
                                          <label className="text-xs">
                                            End time
                                            <Input
                                              aria-label="End time"
                                              type="time"
                                              value={r.end_time}
                                              onChange={(e) =>
                                                patch(r.schedule_group, {
                                                  end_time: e.target.value,
                                                })
                                              }
                                            />
                                          </label>
                                          <label className="text-xs">
                                            Hourly rate (NT$)
                                            <Input
                                              aria-label="Hourly rate"
                                              type="number"
                                              min="0"
                                              value={r.hourly_rate ?? ""}
                                              placeholder="Enter hourly rate (NT$)"
                                              onChange={(e) =>
                                                patch(r.schedule_group, {
                                                  hourly_rate:
                                                    e.target.value === ""
                                                      ? null
                                                      : Number(e.target.value),
                                                })
                                              }
                                            />
                                          </label>
                                          <label className="text-xs">
                                            Capacity (optional)
                                            <Input
                                              aria-label="Capacity"
                                              type="number"
                                              min="1"
                                              step="1"
                                              value={r.slots_total ?? ""}
                                              placeholder="ND (Not Declared)"
                                              onChange={(e) =>
                                                patch(r.schedule_group, {
                                                  slots_total:
                                                    e.target.value === ""
                                                      ? null
                                                      : Number(e.target.value),
                                                })
                                              }
                                            />
                                            <span className="mt-1 block text-[10px] text-muted-foreground">
                                              Optional — leave blank if capacity
                                              is not declared.
                                            </span>
                                          </label>
                                        </fieldset>
                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                          <Button
                                            disabled={
                                              saveShift.isPending ||
                                              save.isPending
                                            }
                                            onClick={() =>
                                              saveShift.mutate({
                                                row: r,
                                                date: activeDate,
                                              })
                                            }
                                          >
                                            {saveShift.isPending
                                              ? "Saving shift…"
                                              : "Save shift"}
                                            <Check size={15} />
                                          </Button>
                                        </div>
                                      </div>
                                    </Card>
                                  ))}
                                </div>
                              </section>
                            );
                          })}
                        </div>
                        {!warehouses.length && (
                          <div className="schedule-empty">
                            <Building2 size={28} />
                            <h3>No warehouses yet</h3>
                            <p>Add a warehouse to configure its shifts.</p>
                          </div>
                        )}
                      </div>
                    ) : step === 2 || step === 3 ? (
                      <Card className="schedule-scope-panel space-y-4 p-5">
                        <h2 className="font-semibold">
                          {step === 2
                            ? "Set registration deadline"
                            : "Configure bonus hours"}
                        </h2>
                        <p className="schedule-scope-summary">
                          Applies to {bonusTargets.length} shift(s) on{" "}
                          {activeDate}. Changes are saved when you save a draft
                          or publish.
                        </p>
                        <fieldset className="flex flex-wrap gap-4 rounded-lg border p-4">
                          <legend className="px-1 text-xs">Apply to</legend>
                          {[
                            ["day", "Entire day"],
                            ["warehouse", "Selected warehouse"],
                            ["shift", "Selected shifts"],
                          ].map(([value, label]) => (
                            <label
                              key={value}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="radio"
                                name="scope"
                                value={value}
                                checked={scope === value}
                                onChange={() => setScope(value)}
                              />
                              {label}
                            </label>
                          ))}
                        </fieldset>
                        {scope === "warehouse" && (
                          <Select
                            label="Target warehouse"
                            value={scopeWarehouse}
                            onChange={(e) => setScopeWarehouse(e.target.value)}
                          >
                            <option value="">Choose warehouse</option>
                            {[
                              ...new Set(rows.map((r) => r.warehouse_name)),
                            ].map((w) => (
                              <option key={w}>{w}</option>
                            ))}
                          </Select>
                        )}
                        {scope === "shift" && (
                          <div className="grid gap-2 rounded-lg border p-4">
                            {rows.map((r) => (
                              <label
                                key={r.schedule_group}
                                className="flex items-center gap-2 text-sm"
                              >
                                <input
                                  type="checkbox"
                                  checked={scopeIds.includes(r.schedule_group)}
                                  onChange={(e) =>
                                    setScopeIds((prev) =>
                                      e.target.checked
                                        ? [...prev, r.schedule_group]
                                        : prev.filter(
                                            (id) => id !== r.schedule_group,
                                          ),
                                    )
                                  }
                                />
                                {r.warehouse_name} {r.start_time} - {r.end_time}
                              </label>
                            ))}
                          </div>
                        )}
                        {step === 2 ? (
                          <>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="block text-xs">
                                Deadline date
                                <Input
                                  type="date"
                                  aria-label="Registration deadline"
                                  max={activeDate}
                                  value={deadline}
                                  onChange={(e) => setDeadline(e.target.value)}
                                />
                              </label>
                              <label className="block text-xs">
                                Deadline time
                                <Input
                                  type="time"
                                  aria-label="Registration deadline time"
                                  value={closingTime}
                                  onChange={(e) =>
                                    setClosingTime(e.target.value)
                                  }
                                  required
                                />
                              </label>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              The deadline must be on or before the work date (
                              {activeDate}). Registration closes at this date
                              and time. Apply the deadline to update the
                              selected shifts, then save a draft or publish.
                            </p>
                            <Button
                              variant="outline"
                              onClick={() => {
                                try {
                                  apply({
                                    booking_deadline: deadlineAtTime(
                                      deadline,
                                      closingTime,
                                      activeDate,
                                    ),
                                  });
                                } catch (e) {
                                  setError((e as Error).message);
                                }
                              }}
                            >
                              Apply deadline
                            </Button>
                          </>
                        ) : (
                          <>
                            <BonusTierEditor
                              value={bonusEditor}
                              mixed={mixedBonuses}
                              onChange={(value) =>
                                setBonusEditors((prev) => ({
                                  ...prev,
                                  [bonusEditorKey]: value,
                                }))
                              }
                              onApply={() => {
                                try {
                                  const payload = bonusPayload(bonusEditor);
                                  apply(payload);
                                } catch (e) {
                                  setError((e as Error).message);
                                }
                              }}
                              onClear={() => {
                                apply({ bonuses: {}, bonus_notes: "" });
                                setBonusEditors((prev) => ({
                                  ...prev,
                                  [bonusEditorKey]: bonusEditorFromRows([]),
                                }));
                              }}
                            />
                          </>
                        )}
                        <ul className="space-y-2 text-xs text-muted-foreground">
                          {rows.map((r) => (
                            <li key={r.schedule_group}>
                              {r.warehouse_name} · {r.start_time} ·{" "}
                              {step === 2
                                ? r.booking_deadline
                                  ? formatDeadline(r.booking_deadline)
                                  : "Not configured"
                                : Object.entries(r.bonuses)
                                    .map(([h, v]) => `${h}h: ${v}`)
                                    .join(" · ") || "No bonus"}
                            </li>
                          ))}
                        </ul>
                      </Card>
                    ) : (
                      <div
                        className="schedule-review"
                        role="region"
                        aria-label="Review selected configuration"
                      >
                        <div className="schedule-review-heading">
                          <div>
                            <h2>Review & publish</h2>
                            <p>
                              {dates.length} date(s) · {allRows.length} shifts.
                              Check each configuration before publishing.
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => go(1)}
                          >
                            Edit configuration
                          </Button>
                        </div>
                        {dates.map((date) => (
                          <Card className="schedule-review-day" key={date}>
                            <header>
                              <CalendarDays size={20} />
                              <h3>{date}</h3>
                              <span>{(daily[date] || []).length} shifts</span>
                            </header>
                            {[
                              ...new Set(
                                (daily[date] || []).map(
                                  (r) => r.warehouse_name,
                                ),
                              ),
                            ].map((name) => (
                              <section key={name}>
                                <h4>
                                  <Building2 size={17} />
                                  {name}
                                </h4>
                                {(daily[date] || [])
                                  .filter((r) => r.warehouse_name === name)
                                  .map((r) => (
                                    <div
                                      className="schedule-review-shift"
                                      key={r.schedule_group}
                                    >
                                      <div>
                                        <strong>
                                          {r.start_time} – {r.end_time}
                                        </strong>
                                        {r.end_time <= r.start_time && (
                                          <span className="schedule-next-day">
                                            Ends next day
                                          </span>
                                        )}
                                      </div>
                                      <dl>
                                        <div>
                                          <dt>Hourly rate</dt>
                                          <dd>
                                            {r.hourly_rate
                                              ? "NT$ " + r.hourly_rate
                                              : "Not set"}
                                            <button
                                              type="button"
                                              className="mt-1 block text-xs font-semibold text-primary underline"
                                              onClick={() =>
                                                editFromReview(date, r, 1)
                                              }
                                            >
                                              {r.hourly_rate
                                                ? "Edit hourly pay"
                                                : "Add hourly pay"}
                                            </button>
                                          </dd>
                                        </div>
                                        <div>
                                          <dt>Capacity</dt>
                                          <dd>{r.slots_total ?? "ND"}</dd>
                                        </div>
                                        <div>
                                          <dt>Deadline</dt>
                                          <dd>
                                            {r.booking_deadline
                                              ? formatDeadline(
                                                  r.booking_deadline,
                                                )
                                              : "Not set"}
                                            <button
                                              type="button"
                                              className="mt-1 block text-xs font-semibold text-primary underline"
                                              onClick={() =>
                                                editFromReview(date, r, 2)
                                              }
                                            >
                                              {r.booking_deadline
                                                ? "Edit deadline"
                                                : "Set deadline"}
                                            </button>
                                            {r.booking_deadline &&
                                              deadlineDate(r.booking_deadline) >
                                                date && (
                                                <p className="schedule-validation-warning">
                                                  Deadline must be on or before{" "}
                                                  {date}.
                                                </p>
                                              )}
                                          </dd>
                                        </div>
                                        <div>
                                          <dt>Bonuses</dt>
                                          <dd>
                                            {Object.entries(r.bonuses)
                                              .map(([h, v]) => h + "h: " + v)
                                              .join(" · ") || "No bonus"}
                                            {r.bonus_notes && (
                                              <p>{r.bonus_notes}</p>
                                            )}
                                            <button
                                              type="button"
                                              className="mt-1 block text-xs font-semibold text-primary underline"
                                              onClick={() =>
                                                editFromReview(date, r, 3)
                                              }
                                            >
                                              Edit bonuses
                                            </button>
                                          </dd>
                                        </div>
                                      </dl>
                                      {(!r.hourly_rate ||
                                        !r.booking_deadline) && (
                                        <p className="schedule-validation-warning">
                                          Complete{" "}
                                          {!r.hourly_rate ? "hourly rate" : ""}
                                          {!r.hourly_rate && !r.booking_deadline
                                            ? " and "
                                            : ""}
                                          {!r.booking_deadline
                                            ? "deadline"
                                            : ""}{" "}
                                          before publishing.
                                        </p>
                                      )}
                                    </div>
                                  ))}
                              </section>
                            ))}
                          </Card>
                        ))}
                        <div className="schedule-review-checklist">
                          <Check size={19} />
                          <span>
                            {allRows.length > 0 &&
                            allRows.every(
                              (r) => r.hourly_rate && r.booking_deadline,
                            )
                              ? "Pay and deadlines configured. Server validation runs when you publish."
                              : "Drafts can be saved without pay/deadlines. Complete required fields before publication."}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="mt-5 flex flex-wrap justify-between gap-3">
                      <Button variant="outline" onClick={() => go(step - 1)}>
                        Back to edit
                      </Button>
                      {step < 4 ? (
                        <Button
                          onClick={() => {
                            try {
                              if (step === 1) validate();
                              go(reached >= 4 ? 4 : step + 1);
                            } catch (e) {
                              setError((e as Error).message);
                            }
                          }}
                        >
                          {reached >= 4
                            ? "Return to review & publish"
                            : step === 1
                              ? "Next: set deadline"
                              : step === 2
                                ? "Next: configure bonuses"
                                : "Next: review & publish"}
                        </Button>
                      ) : (
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            disabled={save.isPending || saveShift.isPending}
                            onClick={() => save.mutate(false)}
                          >
                            Save draft & exit
                          </Button>
                          <Button
                            disabled={
                              save.isPending ||
                              saveShift.isPending ||
                              !!publishIssue
                            }
                            title={publishIssue || undefined}
                            onClick={() => save.mutate(true)}
                          >
                            {save.isPending
                              ? "Saving…"
                              : `Publish ${dates.length} date(s)`}
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
              <span className="sr-only" role="status">
                {summary}
              </span>
            </>
          )}
        </>
      )}
      {(view === "saved" || view === "drafts") &&
        (saved.isPending ? (
          <Loading />
        ) : saved.error ? (
          <ErrorState error={saved.error} retry={saved.refetch} />
        ) : (
          <SavedSchedules
            key={view}
            initialStatus={view === "drafts" ? "draft" : ""}
            rows={savedRows}
            onEdit={editSaved}
            initialDate={
              view === "drafts"
                ? [...savedRows]
                    .filter((s) => s.publication_status === "draft")
                    .sort((a, b) => a.shift_date.localeCompare(b.shift_date))[0]
                    ?.shift_date || activeDate
                : activeDate
            }
          />
        ))}
      <Dialog
        open={!!pendingSavedEdit}
        onOpenChange={(open) => {
          if (!open) setPendingSavedEdit(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Open another saved date?</DialogTitle>
          <DialogDescription>
            Your current unsaved configuration will be replaced. Cancel to
            return and save a draft first.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingSavedEdit(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (pendingSavedEdit) {
                  const next = pendingSavedEdit;
                  setPendingSavedEdit(null);
                  editSaved(next.shift, next.focus, true);
                }
              }}
            >
              Open saved date
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!warehouseEditor}
        onOpenChange={(open) => {
          if (!open) setWarehouseEditor(null);
        }}
      >
        <DialogContent>
          <DialogTitle className="text-xl font-semibold">
            {warehouseEditor?.id ? "Edit warehouse" : "Add warehouse"}
          </DialogTitle>
          <DialogDescription className="my-3 text-xs text-muted-foreground">
            Warehouse locations are shared by all its shifts.
          </DialogDescription>
          <div className="space-y-4">
            <label className="block text-xs">
              Warehouse name
              <Input
                aria-label="Warehouse name"
                autoCapitalize="sentences"
                value={warehouseEditor?.name || ""}
                onBlur={() =>
                  setWarehouseEditor((prev) => ({
                    ...prev,
                    name: (prev?.name || "")
                      .trim()
                      .replace(/^./u, (letter) => letter.toUpperCase()),
                  }))
                }
                onChange={(e) =>
                  setWarehouseEditor((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
              />
            </label>
            <label className="block text-xs">
              Google Maps Location (optional)
              <Input
                aria-label="Warehouse map URL"
                placeholder="Paste the Google Maps location link here"
                value={warehouseEditor?.google_map_url || ""}
                onChange={(e) =>
                  setWarehouseEditor((prev) => ({
                    ...prev,
                    google_map_url: e.target.value,
                  }))
                }
              />
            </label>
            <p className="text-xs text-muted-foreground">
              Open Google Maps → find the warehouse → Share → Copy link → Paste
              here.
            </p>
            <WarehouseMapLink url={warehouseEditor?.google_map_url} />
            <label className="block text-xs">
              Location
              <Input
                value={warehouseEditor?.location || ""}
                onChange={(e) =>
                  setWarehouseEditor((prev) => ({
                    ...prev,
                    location: e.target.value,
                  }))
                }
              />
            </label>
            <label className="block text-xs">
              Worker instructions
              <Textarea
                value={warehouseEditor?.instructions || ""}
                onChange={(e) =>
                  setWarehouseEditor((prev) => ({
                    ...prev,
                    instructions: e.target.value,
                  }))
                }
              />
            </label>
            {warehouseError && (
              <p role="alert" className="text-sm text-destructive">
                {warehouseError}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {warehouseEditor?.id && (
                <Button
                  className="mr-auto"
                  variant="destructive"
                  disabled={warehouseBusy}
                  onClick={() => {
                    setWarehouseError("");
                    setBlockedWarehouseShifts([]);
                    setWarehouseDelete(warehouseEditor as Warehouse);
                  }}
                >
                  <Trash2 size={15} /> Delete warehouse
                </Button>
              )}
              <Button
                variant="outline"
                disabled={warehouseBusy}
                onClick={() => setWarehouseEditor(null)}
              >
                Cancel
              </Button>
              <Button
                disabled={warehouseBusy}
                onClick={() => void saveWarehouse()}
              >
                Save Warehouse
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!warehouseDelete}
        onOpenChange={(open) => {
          if (!open && !warehouseBusy) {
            setWarehouseDelete(null);
            setWarehouseError("");
          }
        }}
      >
        <DialogContent>
          <DialogTitle>Delete warehouse?</DialogTitle>
          <DialogDescription>
            Remove {warehouseDelete?.name} from {activeDate} and future dates?
            It must have no shifts on the selected date. Past dates and existing
            future shifts stay unchanged. This preference is saved in this
            browser.
          </DialogDescription>
          {warehouseError && (
            <p role="alert" className="text-sm text-destructive">
              {warehouseError}
            </p>
          )}
          {blockedWarehouseShifts.length > 0 && (
            <Button
              variant="outline"
              onClick={() => {
                const w = warehouseDelete!;
                setDaily((prev) => ({
                  ...prev,
                  [activeDate]: [
                    ...(prev[activeDate] || []).filter((row) =>
                      row.warehouse_id
                        ? row.warehouse_id !== w.id
                        : row.warehouse_name.trim().toLowerCase() !==
                          w.name.trim().toLowerCase(),
                    ),
                    ...blockedWarehouseShifts.map(fromShift),
                  ],
                }));
                setEditingGroup("");
                setWarehouseDelete(null);
                setWarehouseEditor(null);
                setWarehouseError("");
                setBlockedWarehouseShifts([]);
              }}
            >
              View saved shifts ({blockedWarehouseShifts.length})
            </Button>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={warehouseBusy}
              onClick={() => {
                setWarehouseDelete(null);
                setWarehouseError("");
              }}
            >
              Keep warehouse
            </Button>
            <Button
              variant="destructive"
              disabled={warehouseBusy}
              onClick={() => void deleteWarehouse()}
            >
              {warehouseBusy ? "Deleting..." : "Confirm delete warehouse"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={saveAllConfirm}
        onOpenChange={(open) => {
          if (!saveDay.isPending) setSaveAllConfirm(open);
        }}
      >
        <DialogContent>
          <DialogTitle>Save whole day as draft?</DialogTitle>
          <DialogDescription>
            {activeDate} has published shifts. Save all will save this day's
            complete setup as drafts, including shift removals. Employees cannot
            register for draft shifts until you publish again. Other dates stay
            unchanged.
          </DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={saveDay.isPending}
              onClick={() => setSaveAllConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              disabled={saveDay.isPending}
              onClick={() =>
                saveDay.mutate({ date: activeDate, entries: rows })
              }
            >
              {saveDay.isPending ? "Saving day..." : "Save day as draft"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={copyOpen} onOpenChange={setCopyOpen}>
        <DialogContent>
          <DialogTitle>Copy setup from {activeDate}</DialogTitle>
          <DialogDescription className="my-3 text-sm text-muted-foreground">
            Choose one destination date. Copy this day's warehouses, shifts,
            pay, capacity and bonuses to that date. Deadlines move by the same
            number of days. Nothing is saved until you click Save all, Save
            draft or Publish.
          </DialogDescription>
          <label className="block text-sm">
            Paste to date
            <Input
              type="date"
              aria-label="Paste setup to date"
              min={taiwanDate()}
              value={copyTarget}
              onChange={(e) => {
                setCopyTarget(e.target.value);
                setCopyConfirmed(false);
              }}
            />
          </label>
          {copyTarget === activeDate && (
            <p className="mt-2 text-xs text-destructive">
              Choose a different date from the source day.
            </p>
          )}
          <label className="my-4 flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={copyConfirmed}
              onChange={(e) => setCopyConfirmed(e.target.checked)}
            />
            I understand this replaces the destination date's configuration.
          </label>
          <Button
            disabled={
              !copyConfirmed ||
              !copyTarget ||
              copyTarget === activeDate ||
              copyTarget < taiwanDate() ||
              saveDay.isPending ||
              save.isPending ||
              saveShift.isPending
            }
            onClick={() => {
              const target = copyTarget;
              if (!target || target === activeDate || target < taiwanDate())
                return;
              const offset =
                (Date.parse(target + "T00:00:00Z") -
                  Date.parse(activeDate + "T00:00:00Z")) /
                86400000;
              setDaily((prev) => ({
                ...prev,
                [target]: rows.map((row) => ({
                  ...row,
                  source_id: (
                    prev[target] ||
                    savedRows
                      .filter((shift) => shift.shift_date === target)
                      .map(fromShift)
                  ).find((old) => old.schedule_group === row.schedule_group)
                    ?.source_id,
                  booking_deadline: row.booking_deadline
                    ? copyDeadlineByDays(row.booking_deadline, offset)
                    : null,
                })),
              }));
              setDates((prev) => [...new Set([...prev, target])].sort());
              setActiveDate(target);
              setEditingGroup("");
              setCopyOpen(false);
              setError("");
              go(1);
              toast.success(
                `Setup copied to ${target}. Click Save all to save this day.`,
              );
            }}
          >
            Copy to {copyTarget || "chosen date"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
