import { useLocale } from "./lib/locale";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AttendanceReconciliation } from "./features/AttendanceReconciliation";
import { EmployeeLeaderboard } from "./features/EmployeeLeaderboard";
import {
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  Link,
  useLocation,
} from "react-router-dom";
import {
  Box,
  LayoutDashboard,
  CalendarDays,
  CalendarCheck2,
  Megaphone,
  UserRound,
  Users,
  ShieldCheck,
  ClipboardCheck,
  ClipboardList,
  ChartNoAxesCombined,
  Settings2,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  Activity,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./lib/auth";
import { useRows } from "./lib/data";
import { Button } from "./components/ui/button";
import { Loading } from "./components/feedback";
import AuthPage from "./features/AuthPage";
import { ThemeToggle } from "./components/ThemeToggle";
import { LandingPage } from "./features/LandingPage";

const Dashboard = lazy(() =>
  import("./features/WorkerPages").then((m) => ({ default: m.Dashboard })),
);
const Shifts = lazy(() =>
  import("./features/WorkerPages").then((m) => ({ default: m.Shifts })),
);
const MyShifts = lazy(() =>
  import("./features/WorkerPages").then((m) => ({ default: m.MyShifts })),
);
const Announcements = lazy(() =>
  import("./features/AnnouncementWorkspace").then((m) => ({
    default: m.AnnouncementBoard,
  })),
);
const Profile = lazy(() =>
  import("./features/WorkerPages").then((m) => ({ default: m.ProfilePage })),
);
const Admin = lazy(() =>
  import("./features/OperationsDashboard").then((m) => ({
    default: m.OperationsDashboard,
  })),
);
const Resource = lazy(() =>
  import("./features/AdminPages").then((m) => ({ default: m.ResourcePage })),
);
const DailyRegistrations = lazy(() =>
  import("./features/DailyRegistrations").then((m) => ({
    default: m.DailyRegistrations,
  })),
);
const People = lazy(() =>
  import("./features/WorkforceTables").then((m) => ({
    default: m.PeopleDirectory,
  })),
);
const Documents = lazy(() =>
  import("./features/WorkforceTables").then((m) => ({
    default: m.DocumentsAdminPage,
  })),
);
const AnnouncementAdmin = lazy(() =>
  import("./features/AnnouncementWorkspace").then((m) => ({
    default: m.AnnouncementsAdminPage,
  })),
);
const ScheduleAdmin = lazy(() =>
  import("./features/ScheduleWizard").then((m) => ({
    default: m.ScheduleWizard,
  })),
);
const DailyAllowance = lazy(() =>
  import("./features/DailyAllowance").then((m) => ({
    default: m.DailyAllowance,
  })),
);
const Reports = lazy(() =>
  import("./features/AdminPages").then((m) => ({ default: m.Reports })),
);
const ShiftRegistration = lazy(() =>
  import("./features/ShiftRegistration").then((m) => ({
    default: m.ShiftRegistrationPage,
  })),
);
const RegistrationAnalytics = lazy(() =>
  import("./features/RegistrationAnalytics").then((m) => ({
    default: m.RegistrationAnalyticsPage,
  })),
);

const workerNav = [
  ["/", "Overview", LayoutDashboard],
  ["/shift-registration", "Shift registration", ClipboardList],
  ["/my-shifts", "My shifts", CalendarCheck2],
  ["/announcements", "Announcements", Megaphone],
  ["/profile", "My profile", UserRound],
] as const;
const adminNav = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/workers", "Employee registrations", Users],
  ["/admin/reviews", "Employee Profiles", ShieldCheck],
  ["/admin/shift-forms", "Create shifts & registrations", CalendarDays],
  [
    "/admin/attendance-reconciliation",
    "Attendance Reconciliation",
    ClipboardList,
  ],
  ["/admin/daily-allowance", "Hourly Pay Management", CalendarDays],
  ["/admin/employee-leaderboard", "Employee Leaderboard", Trophy],
  ["/admin/announcements", "Announcements", Megaphone],
  ["/admin/employees", "Employees", Users],
  ["/admin/attendance", "Attendance", ClipboardCheck],
  ["/admin/reports", "Reports", ChartNoAxesCombined],
  ["/admin/settings", "Portal settings", Settings2],
  ["/admin/audit", "Activity log", Activity],
] as const;
function Protected({ admin = false }: { admin?: boolean }) {
  const location = useLocation();
  const { profile } = useAuth();
  if (!profile)
    return location.pathname === "/" ? (
      <LandingPage />
    ) : (
      <Navigate to="/login" replace />
    );
  if (admin && profile.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}
function Home() {
  const { profile } = useAuth();
  return profile?.role === "admin" ? (
    <Navigate to="/admin" replace />
  ) : (
    <Dashboard />
  );
}
function Shell() {
  const { profile, signOut } = useAuth(),
    location = useLocation();
  const [open, setOpen] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const menuClose = useRef<HTMLButtonElement>(null);
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menuClose.current?.focus();
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); menuTrigger.current?.focus(); }
      if (event.key === "Tab") {
        const items = Array.from(document.querySelectorAll<HTMLElement>("#portal-navigation a[href], #portal-navigation button:not(:disabled), #portal-navigation summary"))
          .filter(item => item.getClientRects().length > 0);
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", dismiss); };
  }, [open]);
  const { language, setLanguage } = useLocale();
  const admin = location.pathname.startsWith("/admin");
  const settings = useRows("portal_settings");
  const brand = settings.data?.rows.find((s) => s.key === "branding")?.value;
  const nav = admin ? adminNav : workerNav;
  const title =
    nav.find(([url]) => url === location.pathname)?.[1] ?? "Workspace";
  const zh: Record<string, string> = {
    Overview: "總覽",
    "Available shifts": "可排班次",
    "Shift registration": "班次登記",
    "Shift registration forms": "班次登記表單",
    "Create shifts & registrations": "建立班次與登記",
    "Attendance Reconciliation": "出勤核對",
    "Employee Leaderboard": "員工排行榜",
    "Hourly Pay Management": "Hourly Pay Management",
    "Employee Profiles": "員工資料",
    "My shifts": "我的班次",
    Announcements: "公告",
    "My profile": "個人資料",
    "Employee registrations": "員工註冊",
    "Document reviews": "證件審核",
    "Shifts & warehouses": "班次與倉庫",
    "Dispatch & bookings": "派工與預約",
    Employees: "員工",
    Departments: "部門",
    Attendance: "出勤",
    "Leave requests": "請假申請",
    Reports: "報表",
    "Accounts & recruiters": "帳號與招募",
    "Portal settings": "入口設定",
    "Activity log": "活動紀錄",
    Notifications: "通知",
  };
  async function logout() {
    try {
      await signOut();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <div className="app-shell">
      <div
        className={`mobile-shade ${open ? "visible" : ""}`}
        onClick={() => setOpen(false)}
      />
      <aside id="portal-navigation" aria-label="Main navigation" className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <button ref={menuClose} className="mobile-menu-close lg:hidden" aria-label="Close navigation" onClick={() => { setOpen(false); menuTrigger.current?.focus(); }}><X size={22} /></button>
        <Link
          className="brand"
          to={admin ? "/admin" : "/"}
          onClick={() => setOpen(false)}
        >
          <span className="brand-mark">
            <Box size={22} />
          </span>
          <div>
            <strong className="block text-base tracking-tight">
              {String(brand?.name ?? "hive capital")}
            </strong>
            <span className="text-[9px] font-medium tracking-[.18em] text-muted-foreground">
              WORKFORCE PORTAL
            </span>
          </div>

        </Link>
        <div className="px-4 pt-5">
          <details className="group relative">
            <summary
              aria-label="Workspace menu"
              className="flex cursor-pointer list-none items-center gap-2 rounded-lg border bg-muted/25 p-3 hover:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-orange-50 text-sm font-bold text-primary">
                S
              </span>
              <div className="flex-1">
                <p className="text-xs font-semibold">
                  {String(brand?.partner ?? "Shopee")}{" "}
                  <span className="font-normal text-muted-foreground">
                    Taiwan
                  </span>
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {admin ? "Operations workspace" : "Worker workspace"}
                </p>
              </div>
              <ChevronDown
                size={13}
                className="text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="absolute left-0 right-0 top-full z-40 mt-2 rounded-lg border bg-card p-2 shadow-lg">
              <p className="px-2 py-1 text-xs font-semibold">
                {String(brand?.partner ?? "Shopee")} Taiwan
              </p>
              <p className="mb-2 px-2 text-[10px] text-muted-foreground">
                Current workspace ? {profile?.full_name}
              </p>
              {(admin
                ? [
                    ["/admin", "Overview"],
                    ["/admin/settings", "Workspace settings"],
                    ["/admin/employees", "Employees"],
                  ]
                : [
                    ["/", "Overview"],
                    ["/profile", "My profile"],
                    ["/my-shifts", "My shifts"],
                  ]
              ).map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  className="block rounded-md px-2 py-2 text-xs hover:bg-muted"
                  onClick={(event) => {
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open");
                    setOpen(false);
                  }}
                >
                  {label}
                </Link>
              ))}
              <button
                className="mt-1 w-full rounded-md border-t px-2 py-2 text-left text-xs hover:bg-muted"
                onClick={() => void logout()}
              >
                Sign out
              </button>
            </div>
          </details>
        </div>
        <nav className="flex-1 px-3 py-6">
          <p className="mb-3 px-3 text-[9px] font-semibold tracking-[.16em] text-muted-foreground">
            {admin ? "MANAGEMENT" : "YOUR WORKSPACE"}
          </p>
          {nav.map(([url, label, Icon]) => (
            <div key={url}>
              {admin && url === "/admin/employees" && (
                <p className="mb-3 mt-6 px-3 text-[9px] font-semibold tracking-[.16em] text-muted-foreground">
                  PEOPLE & OPERATIONS
                </p>
              )}
              {admin && url === "/admin/settings" && (
                <p className="mb-3 mt-6 px-3 text-[9px] font-semibold tracking-[.16em] text-muted-foreground">
                  ADMINISTRATION
                </p>
              )}
              <NavLink
                end
                to={url}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={17} />
                {language === "zh" ? zh[label] : label}
                {url === "/shift-registration" && (
                  <span className="ml-auto rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
                    EXPLORE
                  </span>
                )}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="border-t p-4">
          {profile?.role === "admin" && !admin && (
            <Button
              className="mb-3 w-full justify-between"
              variant="outline"
              size="sm"
              asChild
            >
              <Link to="/admin">
                Admin workspace
                <ArrowUpRight size={13} />
              </Link>
            </Button>
          )}
          <div className="flex items-center gap-3 rounded-lg p-2">
            <span className="flex size-9 items-center justify-center rounded-full border border-orange-100 bg-orange-50 text-xs font-semibold text-primary">
              {profile?.full_name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("") || "HC"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {profile?.full_name || "Your account"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {profile?.role === "admin"
                  ? "Administrator"
                  : "Dispatch worker"}
              </p>
            </div>
            <button
              aria-label="Sign out"
              className="rounded p-1 text-muted-foreground hover:bg-muted"
              onClick={() => void logout()}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              className="rounded-md p-1 lg:hidden"
              ref={menuTrigger}
              aria-label="Open navigation"
              aria-expanded={open}
              aria-controls="portal-navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {admin ? "Admin" : "Workspace"}
            </span>
            <span className="hidden text-xs text-muted-foreground/50 sm:inline">
              /
            </span>
            <span className="truncate text-xs font-medium">
              {language === "zh" ? (zh[title] ?? title) : title}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <ThemeToggle />
            <span className="hidden text-[11px] text-muted-foreground sm:block">
              {new Date().toLocaleDateString(
                language === "zh" ? "zh-TW" : "en",
                {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  timeZone: "Asia/Taipei",
                },
              )}
            </span>
            <button
              className="rounded-md border px-2 py-1 text-[10px] font-medium"
              onClick={() => {
                const next = language === "en" ? "zh" : "en";
                setLanguage(next);
                localStorage.setItem("portal-language", next);
                document.documentElement.lang =
                  next === "zh" ? "zh-Hant" : "en";
              }}
            >
              {language === "en" ? "EN / 中文" : "中文 / EN"}
            </button>
            <Link
              to="/announcements"
              aria-label="Announcements"
              className="text-muted-foreground"
            >
              <Megaphone size={17} />
            </Link>
            <span className="flex size-7 items-center justify-center rounded-full bg-orange-50 text-[10px] font-semibold text-primary">
              {profile?.full_name.slice(0, 1) || "H"}
            </span>
          </div>
        </header>
        <main id="main-content" className="page-content">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="page-footer">
          <span>
            © {new Date().getFullYear()} {String(brand?.name ?? "Hive Capital")}
            . Moving forward, together.
          </span>
          <span>TAIWAN · WORKFORCE OPERATIONS</span>
        </footer>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <Routes>
        <Route path="/welcome" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />
        <Route path="/forgot-password" element={<AuthPage />} />
        <Route path="/reset-password" element={<AuthPage />} />
        <Route element={<Protected />}>
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route
              path="shifts"
              element={<Navigate to="/shift-registration" replace />}
            />
            <Route path="shift-registration" element={<ShiftRegistration />} />
            <Route path="my-shifts" element={<MyShifts />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="profile" element={<Profile />} />
            <Route element={<Protected admin />}>
              <Route path="admin" element={<Admin />} />
              <Route path="admin/workers" element={<DailyRegistrations />} />
              <Route path="admin/employees" element={<People employees />} />
              <Route path="admin/reviews" element={<Documents />} />
              <Route
                path="admin/announcements"
                element={<AnnouncementAdmin />}
              />
              <Route
                path="admin/shifts"
                element={<Navigate to="/admin/shift-forms" replace />}
              />
              <Route
                path="admin/dispatch"
                element={<Navigate to="/admin" replace />}
              />
              <Route path="admin/shift-forms" element={<ScheduleAdmin />} />
              <Route
                path="admin/daily-allowance"
                element={<DailyAllowance />}
              />
              <Route
                path="admin/attendance-reconciliation"
                element={<AttendanceReconciliation />}
              />
              <Route
                path="admin/employee-leaderboard"
                element={<EmployeeLeaderboard />}
              />
              <Route
                path="admin/form-fields"
                element={
                  <Navigate to="/admin/registration-analytics" replace />
                }
              />
              <Route
                path="admin/registration-analytics"
                element={<RegistrationAnalytics />}
              />
              <Route path="admin/reports" element={<Reports />} />
              <Route
                path="admin/admins"
                element={<Navigate to="/admin/employees" replace />}
              />
              <Route
                path="admin/notifications"
                element={<Navigate to="/admin" replace />}
              />
              <Route
                path="admin/leave"
                element={<Navigate to="/admin" replace />}
              />
              <Route
                path="admin/departments"
                element={<Navigate to="/admin" replace />}
              />
              <Route path="admin/:resource" element={<Resource />} />
            </Route>
            <Route
              path="*"
              element={
                <div className="py-20 text-center">
                  <h1 className="text-2xl font-semibold">Page not found</h1>
                  <Button className="mt-5" asChild>
                    <Link to="/">Back to overview</Link>
                  </Button>
                </div>
              }
            />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
