import type { Profile } from "@/lib/types";
import { MOCK_ADMIN_ID, MOCK_WORKER_ID } from "./data";

export { MOCK_ADMIN_ID };

// Mock sign-in accounts. Frontend-only placeholder until the backend provides auth.
export interface MockAccount {
  email: string;
  password: string;
  profile: Omit<Profile, "created_at">;
}

export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    email: "admin@shopee.test",
    password: "Admin@12345",
    profile: {
      id: MOCK_ADMIN_ID,
      full_name: "Operations Admin",
      role: "admin",
      admin_code: "HIVE01",
      agency_name: "Hive Capital Dispatch",
    },
  },
  {
    email: "employee@shopee.test",
    password: "Employee@12345",
    profile: {
      id: MOCK_WORKER_ID,
      full_name: "Alex Morgan",
      role: "worker",
      admin_code: null,
      agency_name: "Hive Capital Dispatch",
    },
  },
];
