import type { Field } from "@/components/forms";
import type { Table } from "@/lib/types";
const f = (
  key: string,
  label: string,
  type: Field["type"] = "text",
  extra: Partial<Field> = {},
): Field => ({ key, label, type, ...extra });
export const personalFields: Field[] = [
  f("chinese_name", "Chinese name / 中文姓名"),
  f("gender", "Gender", "select", { options: ["M", "F"] }),
  f("date_of_birth", "Date of birth", "date"),
  f("taiwan_phone", "Taiwan phone", "text", { required: true }),
  f("city", "City / 城市"),
  f("emergency_contact_name", "Emergency contact"),
  f("emergency_contact_phone", "Emergency phone"),
];
export interface Resource {
  table: Table;
  title: string;
  description: string;
  fields: Field[];
  columns: string[];
  search: string;
  order: string;
  readonly?: boolean;
  noCreate?: boolean;
}
export const resources: Record<string, Resource> = {
  workers: {
    table: "workers",
    title: "Worker directory",
    description:
      "Every identity, document, assignment, and compliance detail in one place.",
    search: "full_name",
    order: "registered_at",
    noCreate: true,
    columns: ["full_name", "email", "city", "compliance_status"],
    fields: [
      f("full_name", "Full legal name", "text", { required: true }),
      f("email", "Email", "email", {
        required: true,
        help: "Login email changes must also be confirmed through Supabase Auth.",
      }),
      f("arc_number", "ARC number"),
      ...personalFields,
      f("arc_document", "ARC storage path"),
      f("arc_expiry_date", "ARC expiry", "date"),
      f("arc_ocr_raw", "ARC OCR raw text", "textarea"),
      f("work_permit_document", "Work permit storage path"),
      f("work_permit_expiry_date", "Work permit expiry", "date"),
      f("work_permit_ocr_raw", "Work permit OCR raw text", "textarea"),
      f("compliance_status", "Compliance status", "select", {
        required: true,
        options: [
          "Pending_Review",
          "Compliant",
          "Expiring_Soon",
          "Disqualified",
          "Suspended",
        ],
      }),
      f("total_shifts_worked", "Shifts worked", "number", { min: 0 }),
      f("total_cancellations", "Cancellations", "number", { min: 0 }),
      f("verified_streak", "Verified streak", "number", { min: 0 }),
      f("metadata", "Additional fields (JSONB)", "json"),
    ],
  },
  reviews: {
    table: "worker_reviews",
    title: "Document reviews",
    description:
      "Record internal review notes, reviewer, and review date. Workers cannot read these notes.",
    search: "admin_notes",
    order: "reviewed_at",
    columns: ["id", "admin_notes", "reviewed_at"],
    fields: [
      f("id", "Worker", "text", { ref: "workers", required: true }),
      f("admin_notes", "Internal review notes", "textarea"),
      f("reviewed_by", "Reviewer", "text", { ref: "profiles" }),
      f("reviewed_at", "Reviewed at", "datetime-local"),
    ],
  },
  shifts: {
    table: "shifts",
    title: "Shift management",
    description:
      "Control warehouses, schedules, availability, rates, deadlines, and every bonus tier.",
    search: "title",
    order: "shift_date",
    columns: [
      "title",
      "warehouse_name",
      "shift_date",
      "hourly_rate",
      "reserved_count",
      "slots_total",
      "status",
    ],
    fields: [
      f("title", "Shift title", "text", { required: true }),
      f("warehouse_name", "Warehouse name / 倉庫"),
      f("warehouse_location", "Warehouse location"),
      f("warehouse_address", "Full street address"),
      f("google_map_url", "Google Maps URL", "url"),
      f("shift_date", "Shift date", "date", { required: true }),
      f("shift_type", "Shift type"),
      f("start_time", "Start time", "time", { required: true }),
      f("end_time", "End time", "time", { required: true }),
      f("hourly_rate", "Hourly rate (NT$)", "number", {
        required: true,
        min: 0,
      }),
      f("slots_total", "Capacity (optional)", "number", { min: 1 }),
      f("status", "Status", "select", {
        options: ["Open", "Full", "Completed"],
        required: true,
      }),
      f("registration_due_time", "Deadline display text"),
      f("booking_deadline", "Booking closes at", "datetime-local"),
      f("bonuses", "Bonus tiers (JSONB)", "json", {
        help: 'Use hour keys: {"4":"NT$100","6":"NT$200","8":"NT$300","10":"NT$450","11":"NT$500","12":"NT$600"}',
      }),
      f("bonus_notes", "Bonus notes", "textarea"),
      f("notes", "Worker instructions", "textarea"),
    ],
  },
  announcements: {
    table: "announcements",
    title: "Announcements",
    description:
      "Publish the updates, incentives, and safety notices workers see.",
    search: "title",
    order: "created_at",
    columns: ["title", "category", "is_pinned", "created_at"],
    fields: [
      f("title", "Title", "text", { required: true }),
      f("category", "Category", "select", {
        required: true,
        options: ["Important", "Shift", "Bonus", "Safety"],
      }),
      f("content", "Content", "textarea", { required: true }),
      f("is_pinned", "Pin to top", "checkbox"),
    ],
  },
  employees: {
    table: "employees",
    title: "Employees",
    description:
      "Manage employment details, department assignments, salaries, and emergency contacts.",
    search: "first_name",
    order: "first_name",
    columns: [
      "employee_id",
      "first_name",
      "last_name",
      "designation",
      "employment_type",
      "status",
    ],
    fields: [
      f("first_name", "First name", "text", { required: true }),
      f("last_name", "Last name", "text", { required: true }),
      f("email", "Email", "email", { required: true }),
      f("phone", "Phone", "text", { required: true }),
      f("gender", "Gender", "select", { options: ["Male", "Female", "Other"] }),
      f("date_of_birth", "Date of birth", "date"),
      f("address", "Address", "textarea"),
      f("department_id", "Department", "text", { ref: "departments" }),
      f("designation", "Designation", "text", { required: true }),
      f("joining_date", "Joining date", "date", { required: true }),
      f("employment_type", "Employment type", "select", {
        required: true,
        options: ["Full-time", "Part-time", "Contract", "Intern"],
      }),
      f("salary", "Salary (NT$)", "number", { min: 0 }),
      f("manager", "Manager"),
      f("status", "Status", "select", {
        required: true,
        options: ["Active", "Inactive", "On Leave"],
      }),
      f("emergency_name", "Emergency contact"),
      f("emergency_phone", "Emergency phone"),
      f("notes", "Notes", "textarea"),
    ],
  },
  departments: {
    table: "departments",
    title: "Departments",
    description: "Organize your team and manage department details.",
    search: "name",
    order: "name",
    columns: ["name", "description", "created_at"],
    fields: [
      f("name", "Department name", "text", { required: true }),
      f("description", "Description", "textarea"),
    ],
  },
  attendance: {
    table: "attendance",
    title: "Attendance",
    description: "Track daily attendance, check-in, check-out, and remarks.",
    search: "remarks",
    order: "date",
    columns: [
      "employee_id",
      "date",
      "status",
      "check_in",
      "check_out",
      "remarks",
    ],
    fields: [
      f("employee_id", "Employee", "text", {
        ref: "employees",
        required: true,
      }),
      f("date", "Date", "date", { required: true }),
      f("status", "Status", "select", {
        required: true,
        options: ["Present", "Absent", "Late", "Half Day"],
      }),
      f("check_in", "Check-in", "time"),
      f("check_out", "Check-out", "time"),
      f("remarks", "Remarks", "textarea"),
    ],
  },
  leave: {
    table: "leave_requests",
    title: "Leave requests",
    description: "Review leave requests and record approval decisions.",
    search: "reason",
    order: "applied_on",
    columns: ["employee_id", "leave_type", "start_date", "end_date", "status"],
    fields: [
      f("employee_id", "Employee", "text", {
        ref: "employees",
        required: true,
      }),
      f("leave_type", "Leave type", "select", {
        required: true,
        options: ["Casual Leave", "Sick Leave", "Earned Leave", "Unpaid Leave"],
      }),
      f("start_date", "Start date", "date", { required: true }),
      f("end_date", "End date", "date", { required: true }),
      f("reason", "Reason", "textarea", { required: true }),
      f("status", "Decision", "select", {
        required: true,
        options: ["Pending", "Approved", "Rejected"],
      }),
      f("approved_by", "Approved by", "text", { ref: "profiles" }),
      f("decision_note", "Decision note", "textarea"),
    ],
  },
  settings: {
    table: "portal_settings",
    title: "Portal settings",
    description:
      "Control branding, support details, registration cities, and flexible worker-facing configuration.",
    search: "key",
    order: "key",
    columns: ["key", "value", "updated_at"],
    fields: [
      f("key", "Setting key", "text", { required: true }),
      f("value", "Configuration (JSONB)", "json", { required: true }),
    ],
  },
  audit: {
    table: "audit_logs",
    title: "Activity log",
    description:
      "Server-generated change history. Sensitive document contents are excluded.",
    search: "entity",
    order: "created_at",
    readonly: true,
    columns: [
      "entity",
      "operation",
      "entity_id",
      "changed_fields",
      "created_at",
    ],
    fields: [],
  },
};
