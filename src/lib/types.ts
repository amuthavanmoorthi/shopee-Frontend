export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];
export interface Profile {
  id: string;
  full_name: string;
  role: "worker" | "admin";
  admin_code: string | null;
  agency_name: string;
  created_at: string;
}
export interface Worker {
  nationality?: string;
  permit_number?: string;
  arc_back_document?: string | null;
  arc_review_status?: "Pending" | "Approved" | "Rejected";
  permit_review_status?: "Pending" | "Approved" | "Rejected";
  id: string;
  full_name: string;
  chinese_name: string;
  email: string;
  arc_number: string | null;
  taiwan_phone: string;
  date_of_birth: string | null;
  city: string;
  gender: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  arc_document: string | null;
  arc_expiry_date: string | null;
  arc_ocr_raw: string;
  work_permit_document: string | null;
  work_permit_expiry_date: string | null;
  work_permit_ocr_raw: string;
  compliance_status:
    | "Pending_Review"
    | "Compliant"
    | "Expiring_Soon"
    | "Disqualified"
    | "Suspended";
  assigned_admin: string | null;
  admin_code: string;
  total_shifts_worked: number;
  total_cancellations: number;
  verified_streak: number;
  metadata: Record<string, Json>;
  registered_at: string;
  updated_at: string;
}
export interface Shift {
  warehouse_id?: string | null;
  schedule_group?: string;
  publication_status?: "draft" | "published";
  id: string;
  title: string;
  warehouse_name: string;
  warehouse_location: string;
  warehouse_address: string;
  google_map_url: string;
  shift_date: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  hourly_rate: number;
  registration_due_time: string;
  booking_deadline: string | null;
  bonuses: Record<string, string>;
  bonus_notes: string;
  slots_total: number | null;
  reserved_count: number;
  status: "Open" | "Full" | "Completed";
  notes: string;
  created_at: string;
}
export interface Booking {
  id: string;
  shift_id: string;
  worker_id: string;
  status: "Confirmed" | "Cancelled" | "Completed";
  created_at: string;
  cancelled_at: string | null;
}
export interface Announcement {
  translations?: Record<string, { title: string; content: string }>;
  image_path?: string | null;
  id: string;
  title: string;
  category: "Important" | "Shift" | "Bonus" | "Safety";
  content: string;
  is_pinned: boolean;
  created_at: string;
}
export interface Department {
  id: string;
  name: string;
  description: string;
  created_at: string;
}
export interface Employee {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth: string | null;
  address: string;
  department_id: string | null;
  designation: string;
  joining_date: string;
  employment_type: string;
  salary: number;
  manager: string;
  status: string;
  emergency_name: string;
  emergency_phone: string;
  notes: string;
  created_at: string;
  updated_at: string;
}
export interface Attendance {
  id: string;
  employee_id: string;
  date: string;
  status: string;
  check_in: string | null;
  check_out: string | null;
  remarks: string;
  created_at: string;
}
export interface Leave {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  approved_by: string | null;
  decision_note: string;
  applied_on: string;
}
export interface Review {
  id: string;
  admin_notes: string;
  reviewed_by: string | null;
  reviewed_at: string;
}
export interface Setting {
  id: string;
  key: string;
  value: Record<string, Json>;
  updated_at: string;
}
export interface Audit {
  id: number;
  actor_id: string | null;
  entity: string;
  entity_id: string;
  operation: string;
  changed_fields: string[];
  created_at: string;
}
export interface Notification {
  id: string;
  worker_id: string;
  subject: string;
  body: string;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
}
export interface Entities {
  profiles: Profile;
  workers: Worker;
  worker_reviews: Review;
  shifts: Shift;
  bookings: Booking;
  announcements: Announcement;
  departments: Department;
  employees: Employee;
  attendance: Attendance;
  leave_requests: Leave;
  portal_settings: Setting;
  audit_logs: Audit;
  notification_outbox: Notification;
}
export type Table = keyof Entities;
