import { WarehouseIcon } from "@/components/WarehouseIcon";
import { WarehouseBookingCards } from "@/components/WarehouseBookingCards";
import { isBookable, remainingPlaces } from "@/lib/shift-rules";
import { deadlineDate } from "@/lib/registration-deadline";
import { useEffect, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/forms";
import { Empty, ErrorState, Loading } from "@/components/feedback";
import { useAuth } from "@/lib/auth";
import { useRows, useWorker, useBooking } from "@/lib/data";
import { taiwanDate } from "@/lib/utils";
import { PageHeading } from "./WorkerPages";
import { ScheduleFilters } from "@/components/ScheduleFilters";
import { DataTable } from "@/components/DataTable";

type FormRow = {
  id: string;
  title: string;
  title_zh: string;
  description: string;
  description_zh: string;
  status: "draft" | "live" | "paused" | "closed";
  opens_at: string | null;
  closes_at: string | null;
  created_at: string;
  updated_at: string;
};
type FieldRow = {
  id: string;
  form_id: string;
  field_key: string;
  label: string;
  label_zh: string;
  description: string;
  description_zh: string;
  input_type: string;
  required: boolean;
  options: string[];
  validation: Record<string, unknown>;
  position: number;
  is_system: boolean;
};
const warehouseChoices = [
  "Weishi Warehouse (緯士倉)",
  "Renmei Warehouse (仁美倉)",
  "High-Speed Rail South Warehouse (高鐵南倉)",
  "Yangmei Warehouse (楊梅倉)",
  "Guanyin Warehouse (觀音倉)",
  "North Jianguo Warehouse (Evergreen EVA) (北建國倉 (長榮))",
  "North Guoji Warehouse (北國際倉)",
  "North Shuiyuan Warehouse (北水源倉)",
];
const systemFields = [
  {
    field_key: "shift_date",
    label: "Shift Date / 排班日期",
    label_zh: "排班日期",
    description: "Registration is for this shift date",
    description_zh: "本表單登記之工作排班日期",
    input_type: "date",
    required: true,
    position: 10,
    is_system: true,
  },
  {
    field_key: "full_name",
    label: "Full Name / 姓名",
    label_zh: "姓名",
    description: "Enter your full name as on your work badge",
    description_zh: "請輸入工作證上的全名",
    input_type: "text",
    required: true,
    position: 20,
    is_system: true,
  },
  {
    field_key: "arc_number",
    label: "ARC Number / 居留證號 (ARC No.)",
    label_zh: "居留證號 (ARC No.)",
    description:
      "Only CAPITAL letters and numbers allowed (e.g. A123456789 or AC12345678)",
    description_zh: "僅允許大寫英文字母與數字",
    input_type: "text",
    required: true,
    position: 30,
    is_system: true,
  },
  {
    field_key: "email",
    label: "Email Address / 電子信箱",
    label_zh: "電子信箱",
    description: "Required for confirmation and shift dispatch notices",
    description_zh: "接收排班確認信與異動通知",
    input_type: "email",
    required: true,
    position: 40,
    is_system: true,
  },
  {
    field_key: "warehouse",
    label: "Select Warehouse / 選擇工作倉庫",
    label_zh: "選擇工作倉庫",
    description: "Active Shopee Warehouses in Taoyuan",
    description_zh: "桃園蝦皮工作倉庫",
    input_type: "select",
    required: true,
    position: 50,
    is_system: true,
    options: warehouseChoices,
  },
  {
    field_key: "time_slot",
    label: "Time Slot / 班次時段",
    label_zh: "班次時段",
    description: "Only enabled time slots with available capacity are shown",
    description_zh: "僅顯示開放且有名額的班次時段",
    input_type: "select",
    required: true,
    position: 60,
    is_system: true,
  },
];
const mockForm: FormRow = {
  id: "mock-form",
  title: "Shopee Warehouse Shift Registration",
  title_zh: "Shopee 倉庫排班登記",
  description:
    "Register for one shift at one Shopee warehouse. One shift per person per day.",
  description_zh: "登記一個 Shopee 倉庫班次。每人每日限登記一個班次。",
  status: "live",
  opens_at: null,
  closes_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};
function textOf(value: unknown) {
  return typeof value === "string" ? value : "";
}
function optionList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((x): x is string => typeof x === "string")
    : [];
}
function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
export function ShiftRegistrationPage() {
  const { profile } = useAuth();
  const workerQuery = useWorker();
  const worker = workerQuery.worker;
  const readOnly = profile?.role === "admin";
  const client = useQueryClient();
  const previewBooking = useBooking();
  const forms = [mockForm];
  const fields = systemFields.map((x, i) => ({
    ...x,
    id: `mock-field-${i}`,
    form_id: mockForm.id,
    label_zh: x.label_zh,
    description_zh: x.description_zh,
    options: x.field_key === "warehouse" ? [] : "options" in x ? x.options : [],
    validation: {},
  })) as FieldRow[];
  const shifts = useRows("shifts", {
    size: 1000,
    gte: { shift_date: taiwanDate() },
    order: "shift_date",
  });
  const today = taiwanDate();
  const nowTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  const available = (shifts.data?.rows ?? []).filter(
    (s) =>
      s.publication_status !== "draft" &&
      s.status === "Open" &&
      (s.slots_total === null || s.reserved_count < s.slots_total) &&
      (s.shift_date > today ||
        (s.shift_date === today && s.start_time.slice(0, 5) > nowTime)),
  );
  const [date, setDate] = useState(
      new URLSearchParams(window.location.search).get("date") || taiwanDate(1),
    ),
    [warehouse, setWarehouse] = useState(""),
    [warehouseSearch, setWarehouseSearch] = useState(""),
    [shiftId, setShiftId] = useState(""),
    [answers, setAnswers] = useState<Record<string, unknown>>({}),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [submitted, setSubmitted] = useState(false);
  const dates = [...new Set(available.map((s) => s.shift_date))].sort();
  const warehouseField = fields.find(
    (field) => field.field_key === "warehouse",
  );
  const configuredWarehouses = optionList(warehouseField?.options);
  const warehouses = [
    ...new Set(
      available
        .filter((s) => !date || s.shift_date === date)
        .map((s) => s.warehouse_name)
        .filter(
          (name) =>
            !!name &&
            (!configuredWarehouses.length ||
              configuredWarehouses.includes(name)),
        ),
    ),
  ].sort();
  const slots =
    date && warehouse
      ? available
          .filter(
            (s) => s.shift_date === date && s.warehouse_name === warehouse,
          )
          .sort((a, b) => a.start_time.localeCompare(b.start_time))
      : [];
  const [linkedShift, setLinkedShift] = useState(() =>
    new URLSearchParams(window.location.search).get("shift"),
  );
  useEffect(() => {
    if (!linkedShift || !shifts.data) return;
    const target = shifts.data.rows.find((s) => s.id === linkedShift);
    if (target && isBookable(target)) {
      setDate(target.shift_date);
      setWarehouse(target.warehouse_name);
      setShiftId(target.id);
    }
    setLinkedShift(null);
  }, [linkedShift, shifts.data]);
  const submit = useMutation({
    mutationFn: async () => {
      const schema: Record<string, z.ZodTypeAny> = {};
      for (const f of fields.filter((item) => !item.is_system)) {
        const minLength = Number(f.validation?.min_length);
        const min = f.required
          ? Math.max(1, Number.isInteger(minLength) ? minLength : 0)
          : Number.isInteger(minLength)
            ? minLength
            : 0;
        let validator: z.ZodTypeAny;
        if (f.input_type === "checkbox") {
          validator = f.required
            ? z.array(z.string()).min(1, "Choose at least one option")
            : z.array(z.string()).optional();
        } else if (f.input_type === "select" || f.input_type === "radio") {
          const choices = optionList(f.options);
          const choice = choices.length
            ? z.enum(choices as [string, ...string[]])
            : z.string();
          validator = f.required ? choice : choice.optional().or(z.literal(""));
        } else {
          let value = z
            .string()
            .min(
              min,
              f.required
                ? `${f.label} is required`
                : `Enter at least ${min} characters`,
            )
            .max(
              f.input_type === "textarea" ? 5000 : 1000,
              "Answer is too long",
            );
          if (f.input_type === "email")
            value = value.email("Enter a valid email address");
          if (f.input_type === "number")
            value = value.regex(/^-?\d+(\.\d{1,4})?$/, "Enter a valid number");
          if (f.input_type === "date")
            value = value.regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date");
          validator = f.required ? value : value.optional().or(z.literal(""));
        }
        schema[f.field_key] = validator;
      }
      const parsed = z.object(schema).safeParse(answers);
      if (!parsed.success) {
        const next: Record<string, string> = {};
        for (const issue of parsed.error.issues)
          next[String(issue.path[0])] = issue.message;
        setErrors(next);
        throw new Error("Check the highlighted form fields.");
      }
      setErrors({});
      if (readOnly) throw new Error("Administrator preview is read-only.");
      if (!worker || !shiftId)
        throw new Error("Choose a shift before submitting.");
      await previewBooking.mutateAsync({ shiftId, cancel: false });
      return "submitted";
    },
    onSuccess: async () => {
      setSubmitted(true);
      toast.success("Your shift registration is confirmed.");
      await Promise.all([
        client.invalidateQueries({
          queryKey: [profile?.id, "shift_registration"],
        }),
        client.invalidateQueries({ queryKey: [profile?.id, "bookings"] }),
        client.invalidateQueries({ queryKey: [profile?.id, "shifts"] }),
        client.invalidateQueries({ queryKey: [profile?.id, "snapshot"] }),
      ]);
    },
    onError: (error) => {
      if (!(
        error instanceof Error &&
        error.message === "Check the highlighted form fields."
      ))
        toast.error(errorText(error));
    },
  });
  if (shifts.isPending) return <Loading />;
  if (shifts.error)
    return <ErrorState error={shifts.error} retry={shifts.refetch} />;
  if (!forms.length)
    return (
      <>
        <PageHeading
          eyebrow="SHIFT REGISTRATION"
          title="Register for a shift"
          description="Choose from shifts published by your administrator."
        />
        <Empty
          title="No open registration form"
          description="Your administrator will publish the next registration window here."
        />
      </>
    );
  if (workerQuery.isPending) return <Loading />;
  if (!worker && !readOnly)
    return (
      <Empty
        title="Worker profile missing"
        description="Ask an administrator to check your account before registering."
      />
    );
  if (submitted)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700">
          ✓
        </div>
        <h1 className="text-2xl font-semibold">Registration confirmed</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your selected shift is on your My shifts page. If plans change, use
          the normal cancellation flow.
        </p>
      </Card>
    );
  const arcValid =
    !!worker?.arc_number && /^[A-Z0-9]{8,12}$/.test(worker.arc_number);
  const isChinese = document.documentElement.lang === "zh-Hant";
  const dayRows = (shifts.data?.rows ?? []).filter(
    (s) =>
      s.publication_status !== "draft" &&
      s.shift_date === date &&
      s.warehouse_name.toLowerCase().includes(warehouseSearch.toLowerCase()) &&
      (!configuredWarehouses.length ||
        configuredWarehouses.includes(s.warehouse_name)),
  );
  const selected = dayRows.find((s) => s.id === shiftId);
  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">
          {isChinese ? "蝦皮倉庫排班登記" : "Shopee Warehouse Shift Booking"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isChinese
            ? "選擇日期、倉庫及班次，使用您的個人資料登記。"
            : "Choose a date, warehouse and shift to register with your worker profile."}
        </p>
      </div>
      <Card className="mb-5 p-5">
        <ScheduleFilters
          shifts={(shifts.data?.rows ?? []).filter(
            (s) =>
              !configuredWarehouses.length ||
              configuredWarehouses.includes(s.warehouse_name),
          )}
          date={date}
          onDate={(value) => {
            setDate(value);
            setShiftId("");
            setWarehouse("");
          }}
          search={warehouseSearch}
          onSearch={setWarehouseSearch}
        />
      </Card>
      {worker && !readOnly && (
        <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-semibold">{worker.full_name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              ARC: {worker.arc_number || "Not provided"} · {worker.email}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Your registration uses the information in My profile.
          </p>
        </Card>
      )}
      {readOnly && (
        <Card className="mb-5 p-4 text-sm">
          Administrator preview. Published shifts are shown as workers see them.
          Registration is available from worker accounts.
        </Card>
      )}
      {!arcValid && !readOnly && (
        <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Complete your identity information and get document approval before
          registering. Contact an administrator if your legal name or ARC needs
          correction.
        </p>
      )}
      <WarehouseBookingCards
        shifts={dayRows}
        selectedId={shiftId}
        reason={
          readOnly
            ? "Administrator preview is read-only."
            : !arcValid
              ? "Complete your identity details."
              : ""
        }
        onChoose={(s) => {
          setShiftId(s.id);
          setWarehouse(s.warehouse_name);
          requestAnimationFrame(() =>
            document
              .getElementById("confirm-registration")
              ?.scrollIntoView({ behavior: "smooth", block: "start" }),
          );
        }}
      />
      {selected && (
        <Card
          id="confirm-registration"
          className="mt-5 space-y-5 p-5 scroll-mt-6"
        >
          <h2 className="text-lg font-semibold">Confirm registration</h2>
          <p className="flex items-center gap-3 text-sm">
            <WarehouseIcon />
            <span>{selected.warehouse_name} · {selected.shift_date} ·{" "}
            {selected.start_time.slice(0, 5)}–{selected.end_time.slice(0, 5)}
            </span>
          </p>
          {selected.notes && (
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">
              {selected.notes}
            </p>
          )}
          {selected.bonus_notes && (
            <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
              {selected.bonus_notes}
            </p>
          )}
          {fields
            .filter((f) => !f.is_system)
            .map((field) => (
              <CustomField
                key={field.id}
                field={field}
                label={
                  isChinese && field.label_zh ? field.label_zh : field.label
                }
                value={answers[field.field_key]}
                error={errors[field.field_key]}
                onChange={(value) =>
                  setAnswers((prev) => ({ ...prev, [field.field_key]: value }))
                }
              />
            ))}
          <div className="flex justify-end">
            <Button
              disabled={
                submit.isPending ||
                !arcValid ||
                fields.filter((f) => f.is_system).length !== 6
              }
              onClick={() => submit.mutate()}
            >
              {submit.isPending ? "Submitting…" : "Submit registration"}
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}

function FormField({
  label,
  help,
  error,
  required,
  children,
}: {
  label: string;
  help: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        {label}
        {required && (
          <span className="ml-1 text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {help && <p className="-mt-1 text-xs text-muted-foreground">{help}</p>}
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
function TimeSlotChoices({
  slots,
  selected,
  enabled,
  onChange,
}: {
  slots: {
    id: string;
    start_time: string;
    end_time: string;
    slots_total: number | null;
    reserved_count: number;
  }[];
  selected: string;
  enabled: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {slots.map((shift) => {
        const overnight = shift.end_time <= shift.start_time;
        const remaining =
          shift.slots_total === null
            ? null
            : Math.max(0, shift.slots_total - shift.reserved_count);
        return (
          <label
            key={shift.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${selected === shift.id ? "border-primary bg-primary/5" : "hover:border-primary/40"}`}
          >
            <input
              type="radio"
              name="time-slot"
              value={shift.id}
              checked={selected === shift.id}
              onChange={() => onChange(shift.id)}
              disabled={!enabled}
              required
              className="mt-1 accent-orange-600"
            />
            <span className="text-sm">
              <strong>
                {shift.start_time.slice(0, 5)}–{shift.end_time.slice(0, 5)}
                {overnight ? " (Next Day)" : ""}
              </strong>
              <span className="block text-xs text-muted-foreground">
                {remaining} places left
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
function CustomField({
  field,
  label,
  value,
  error,
  onChange,
}: {
  field: FieldRow;
  label: string;
  value: unknown;
  error?: string;
  onChange: (v: unknown) => void;
}) {
  const options = optionList(field.options);
  return (
    <FormField
      label={label}
      help={field.description}
      error={error}
      required={field.required}
    >
      {field.input_type === "textarea" ? (
        <Textarea
          aria-label={label}
          value={textOf(value)}
          onChange={(e) => onChange(e.target.value)}
          maxLength={5000}
        />
      ) : field.input_type === "select" ? (
        <Select
          label={label}
          value={textOf(value)}
          onChange={(e) => onChange(e.target.value)}
          required={field.required}
        >
          <option value="">Choose an option</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
      ) : field.input_type === "radio" ? (
        <div className="space-y-2">
          {options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={field.field_key}
                checked={value === o}
                onChange={() => onChange(o)}
                className="accent-orange-600"
              />
              {o}
            </label>
          ))}
        </div>
      ) : field.input_type === "checkbox" ? (
        <div className="space-y-2">
          {options.map((o) => {
            const chosen = optionList(value);
            return (
              <label key={o} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={chosen.includes(o)}
                  onChange={(e) =>
                    onChange(
                      e.target.checked
                        ? [...chosen, o]
                        : chosen.filter((x) => x !== o),
                    )
                  }
                  className="accent-orange-600"
                />
                {o}
              </label>
            );
          })}
          {!options.length && (
            <p className="text-xs text-amber-800">
              An administrator needs to add checkbox choices.
            </p>
          )}
        </div>
      ) : (
        <Input
          aria-label={label}
          type={
            field.input_type === "email" ||
            field.input_type === "number" ||
            field.input_type === "date"
              ? field.input_type
              : "text"
          }
          value={textOf(value)}
          onChange={(e) => onChange(e.target.value)}
          maxLength={field.input_type === "textarea" ? 5000 : 1000}
          required={field.required}
        />
      )}
    </FormField>
  );
}
