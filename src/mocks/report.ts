// Sample admin report summary (replaces the server report).
export function mockAdminReport(): Record<string, unknown> {
  return {
    employees: 1,
    active_employees: 1,
    payroll: 45000,
    attendance: [],
    leave: [],
    departments: [{ department: "Logistics", employees: 1, payroll: 45000 }],
    workers: 1,
    compliance: [{ status: "Compliant", count: 1 }],
  };
}
