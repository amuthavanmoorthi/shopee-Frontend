import { AdminPageTitle } from "@/components/AdminPageTitle";
import { EmployeeProfileSetup } from "./EmployeeProfileSetup";
import { useAttendancePerformance } from "@/lib/use-attendance-performance";
import { WarehouseIcon } from "@/components/WarehouseIcon";
import { HotJobs } from "@/components/HotJobs";
import { RegistrationDeadline } from "@/components/RegistrationDeadline";
import { Localized } from "@/lib/locale";
import { useState, useEffect } from "react";
import { canCancelBooking } from "@/lib/shift-rules";
import { Link, useLocation } from "react-router-dom";
import {
  BriefcaseBusiness,
  ArrowRight,
  CalendarDays,
  Flame,
  Clock3,
  MapPin,
  ArrowUpRight,
  ShieldCheck,
  Pin,
  Gift,
  CheckCircle2,
  ChevronRight,
  Search,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import {
  useRows,
  useWorker,
  useSnapshot,
  useBooking,
  useSave,
} from "@/lib/data";
import { taiwanDate, money, safeUrl, daysRemaining } from "@/lib/utils";
import type { Shift } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, RecordForm } from "@/components/forms";
import { Status } from "@/components/Status";
import { Loading, ErrorState, Empty } from "@/components/feedback";
import { DocumentCard } from "./Documents";
export function PageHeading({
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  const admin = useLocation().pathname.startsWith("/admin");
  if (admin)
    return (
      <Localized>
        <header className="admin-page-header">
          <AdminPageTitle title={title} description={description} />
          {children && (
            <div className="flex flex-wrap items-center gap-2">{children}</div>
          )}
        </header>
      </Localized>
    );
  return (
    <Localized>
      {
        <>
          <h1 className="sr-only">{title}</h1>
          {children && (
            <div className="mb-4 flex flex-wrap justify-end gap-2">
              {children}
            </div>
          )}
        </>
      }
    </Localized>
  );
}
function SectionHeading({
  title,
  to,
  label = "View all",
}: {
  title: string;
  to: string;
  label?: string;
}) {
  return (
    <Localized>
      {
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          <Link
            to={to}
            className="flex items-center gap-1 text-xs font-medium text-primary"
          >
            {label}
            <ChevronRight size={14} />
          </Link>
        </div>
      }
    </Localized>
  );
}
export function Stat({
  label,
  value,
  icon: Icon,
  note,
}: {
  label: string;
  value: string | number;
  icon: typeof CalendarDays;
  note: string;
}) {
  return (
    <Localized>
      {
        <Card className="p-5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">{label}</span>
            <Icon size={17} />
          </div>
          <div className="mb-1 mt-4 text-3xl font-semibold tracking-tight">
            {value}
          </div>
          <p className="text-[11px] text-muted-foreground">{note}</p>
        </Card>
      }
    </Localized>
  );
}
export function Dashboard() {
  const { profile } = useAuth(),
    workerQuery = useWorker(),
    snapshot = useSnapshot(),
    attendance = useAttendancePerformance();
  const announcements = useRows("announcements", {
      size: 3,
      order: "is_pinned",
      ascending: false,
    }),
    shifts = useRows("shifts", {
      size: 1000,
      gte: {
        shift_date: taiwanDate(),
      },
      order: "shift_date",
    }),
    settings = useRows("portal_settings");
  const worker = workerQuery.worker,
    stats = snapshot.data,
    performance = attendance.data?.find((row) => row.worker_id === profile?.id),
    brand = settings.data?.rows.find((s) => s.key === "branding")?.value;
  if (workerQuery.isPending) return <Localized>{<Loading />}</Localized>;
  if (workerQuery.error)
    return (
      <Localized>
        {<ErrorState error={workerQuery.error} retry={workerQuery.refetch} />}
      </Localized>
    );
  if (!worker)
    return (
      <Localized>
        {
          <Empty
            title="Worker profile missing"
            description="Ask your administrator to check your account migration."
          />
        }
      </Localized>
    );
  const expiring = [
    worker.arc_expiry_date,
    worker.work_permit_expiry_date,
  ].some((d) => {
    const n = daysRemaining(d);
    return n !== null && n <= 7;
  });
  return (
    <Localized>
      {
        <>
          <PageHeading
            eyebrow="YOUR WORKDAY, SIMPLIFIED"
            title={`Welcome back, ${profile?.full_name.split(" ")[0] || "there"} 👋`}
            description={String(
              brand?.welcome ?? "Your next opportunity starts here.",
            )}
          >
            <Badge className="border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
              <ShieldCheck size={13} />
              {worker.compliance_status.replaceAll("_", " ")}
            </Badge>
          </PageHeading>
          <div className="hero-panel mb-6">
            <div className="relative z-10 max-w-lg">
              <Badge className="mb-4 border-white/25 bg-white/10 text-white">
                HIVE CAPITAL × SHOPEE
              </Badge>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                A good day starts
                <br />
                with your next shift.
              </h2>
              <p className="mb-6 mt-3 max-w-sm text-sm leading-6 text-white/75">
                Explore warehouse opportunities, find your perfect schedule, and
                make every shift count.
              </p>
              <Button
                className="bg-white text-primary hover:bg-orange-50"
                asChild
              >
                <Link to="/shifts">
                  Find a shift
                  <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit" />
              <div className="parcel parcel-a">
                <span>hive.</span>
              </div>
              <div className="parcel parcel-b">
                <BriefcaseBusiness size={42} />
              </div>
              <div className="parcel parcel-c">
                <CheckCircle2 size={36} />
              </div>
              <div className="art-label">
                <span className="size-2 rounded-full bg-emerald-400" />{" "}
                OPPORTUNITIES AHEAD
              </div>
            </div>
          </div>
          {expiring && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Your identity documents are expired or expiring within 7 days.
              Upload renewed copies below to keep your account eligible.
            </div>
          )}
          <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat
              label="Upcoming shifts"
              value={stats?.upcoming ?? "—"}
              icon={CalendarDays}
              note="Your confirmed schedule"
            />
            <Stat
              label="Applied shifts"
              value={
                attendance.error || attendance.isPending
                  ? "?"
                  : (performance?.applied ?? 0)
              }
              icon={BriefcaseBusiness}
              note="This month ? active registrations"
            />
            <Stat
              label="Confirmed shifts"
              value={
                attendance.error || attendance.isPending
                  ? "?"
                  : (performance?.confirmed ?? 0)
              }
              icon={CheckCircle2}
              note="This month ? confirmed work slots"
            />
            <Stat
              label="Attended shifts"
              value={
                attendance.error || attendance.isPending
                  ? "?"
                  : (performance?.attended ?? 0)
              }
              icon={CalendarDays}
              note="This month ? verified from attendance reports"
            />
          </div>
          {attendance.error && (
            <p role="status" className="mb-5 text-sm text-muted-foreground">
              Attendance statistics are unavailable. Please try again later.
            </p>
          )}
          <div className="grid gap-7 xl:grid-cols-[1.65fr_1fr]">
            <div>
              <SectionHeading
                title="Your documents"
                to="/profile"
                label="Manage profile"
              />
              <div className="mb-7 grid gap-4 md:grid-cols-2">
                <DocumentCard worker={worker} kind="arc" />
                <DocumentCard worker={worker} kind="permit" />
              </div>
              {shifts.error ? (
                <ErrorState error={shifts.error} retry={shifts.refetch} />
              ) : (
                <HotJobs shifts={shifts.data?.rows ?? []} />
              )}
            </div>
            <div>
              <SectionHeading title="The noticeboard" to="/announcements" />
              <Card>
                {announcements.error ? (
                  <ErrorState error={announcements.error} />
                ) : (
                  announcements.data?.rows.map((a, i) => (
                    <div key={a.id} className={`p-5 ${i ? "border-t" : ""}`}>
                      <div className="mb-3 flex items-center gap-2">
                        <span className="rounded-md bg-orange-50 p-1.5 text-primary">
                          {a.category === "Bonus" ? (
                            <Gift size={14} />
                          ) : a.is_pinned ? (
                            <Pin size={14} />
                          ) : (
                            <ShieldCheck size={14} />
                          )}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {a.category}
                        </span>
                        {a.is_pinned && (
                          <Badge className="ml-auto border-orange-100 bg-orange-50 text-primary">
                            Pinned
                          </Badge>
                        )}
                      </div>
                      <h3 className="mb-2 text-sm font-semibold">{a.title}</h3>
                      <p className="line-clamp-3 text-xs leading-6 text-muted-foreground">
                        {a.content}
                      </p>
                    </div>
                  ))
                )}
                {announcements.data?.rows.length === 0 && (
                  <Empty title="You’re all caught up" />
                )}
              </Card>
              <div className="mt-5 rounded-xl border border-dashed p-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck size={17} className="text-primary" />
                  We’re here for you
                </div>
                <p className="mb-3 mt-2 text-xs leading-6 text-muted-foreground">
                  Questions about your shifts or documents? Your dispatch team
                  can help.
                </p>
                {brand?.support_email ? (
                  <a
                    className="text-xs font-semibold text-primary"
                    href={`mailto:${brand.support_email}`}
                  >
                    Contact your team{" "}
                    <ArrowUpRight className="inline" size={13} />
                  </a>
                ) : (
                  <Link
                    className="text-xs font-semibold text-primary"
                    to="/profile"
                  >
                    View your recruiter details →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </>
      }
    </Localized>
  );
}
function ShiftCard({
  shift,
  booked,
  canBook,
}: {
  shift: Shift;
  booked: boolean;
  canBook: boolean;
}) {
  const mutation = useBooking();
  const map = safeUrl(shift.google_map_url);
  return (
    <Localized>
      {
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b p-5">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <WarehouseIcon />
                <h3 className="font-semibold">{shift.warehouse_name}</h3>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin size={13} />
                {shift.warehouse_address || shift.warehouse_location}
              </p>
            </div>
            {map && (
              <Button variant="outline" size="sm" asChild>
                <a href={map} target="_blank" rel="noreferrer">
                  Directions
                  <ArrowUpRight size={14} />
                </a>
              </Button>
            )}
          </div>
          <div className="p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge className="mb-2 border-slate-200 bg-slate-50 text-slate-600">
                  {shift.shift_type || "Warehouse shift"}
                </Badge>
                <h4 className="text-lg font-semibold">
                  {shift.start_time.slice(0, 5)} – {shift.end_time.slice(0, 5)}
                </h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  {shift.title} · {shift.shift_date}
                </p>
              </div>
              <div className="text-right">
                <strong className="text-2xl font-semibold text-primary">
                  {money(shift.hourly_rate)}
                </strong>
                <p className="text-xs text-muted-foreground">per hour</p>
              </div>
            </div>
            {Object.keys(shift.bonuses ?? {}).length > 0 && (
              <div className="mb-4 rounded-lg bg-emerald-50/70 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                  <Gift size={13} />
                  Attendance rewards
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(shift.bonuses)
                    .sort((a, b) => Number(a) - Number(b))
                    .filter((h) => shift.bonuses[h])
                    .map((h) => (
                      <span
                        key={h}
                        className="rounded-md border border-emerald-100 bg-white px-2 py-1 text-xs"
                      >
                        <span className="text-muted-foreground">{h}h </span>
                        <strong className="text-emerald-700">
                          {shift.bonuses[h]}
                        </strong>
                      </span>
                    ))}
                </div>
                {shift.bonus_notes && (
                  <p className="mt-2 text-[11px] text-emerald-800">
                    {shift.bonus_notes}
                  </p>
                )}
              </div>
            )}
            <p className="mb-3 text-xs leading-5 text-muted-foreground">
              {shift.notes}
            </p>
            <div className="mb-4 flex justify-between text-[11px] text-muted-foreground">
              <span>
                {shift.slots_total === null
                  ? "ND"
                  : Math.max(0, shift.slots_total - shift.reserved_count)}{" "}
                of {shift.slots_total} spots left
              </span>
            </div>
            <RegistrationDeadline shift={shift} />
            <Button
              className="w-full"
              variant={booked ? "outline" : "default"}
              disabled={
                mutation.isPending ||
                (!booked &&
                  (!canBook ||
                    shift.status !== "Open" ||
                    (shift.slots_total !== null &&
                      shift.reserved_count >= shift.slots_total)))
              }
              onClick={() =>
                mutation.mutate({
                  shiftId: shift.id,
                  cancel: booked,
                })
              }
            >
              {mutation.isPending
                ? "Updating…"
                : booked
                  ? "Cancel booking"
                  : !canBook
                    ? "Document approval required"
                    : shift.status !== "Open"
                      ? "Booking closed"
                      : "Book this shift"}
              {!booked && <ArrowRight size={15} />}
            </Button>
          </div>
        </Card>
      }
    </Localized>
  );
}
export function Shifts() {
  const params = new URLSearchParams(window.location.search);
  const [date, setDate] = useState(params.get("date") || taiwanDate(1)),
    [warehouse, setWarehouse] = useState(""),
    [page, setPage] = useState(0);
  const { worker } = useWorker();
  const { profile } = useAuth();
  const result = useRows("shifts", {
      size: 24,
      page,
      eq: {
        shift_date: date,
      },
      search: warehouse,
      searchColumn: "warehouse_name",
      order: "warehouse_name",
    }),
    bookings = useRows("bookings", {
      size: 1000,
      eq: {
        worker_id: profile?.id ?? "",
        status: "Confirmed",
      },
    });
  const canBook =
    !!worker &&
    ["Compliant", "Expiring_Soon"].includes(worker.compliance_status);
  return (
    <Localized>
      {
        <>
          <PageHeading
            eyebrow="FIND YOUR NEXT OPPORTUNITY"
            title="Available shifts"
            description="Choose your day, find your warehouse, and make it count."
          />
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
            {Array.from(
              {
                length: 10,
              },
              (_, i) => taiwanDate(i),
            ).map((d, i) => (
              <button
                key={d}
                onClick={() => {
                  setDate(d);
                  setPage(0);
                }}
                className={`min-w-[78px] rounded-xl border px-4 py-3 text-center transition-colors ${date === d ? "border-primary bg-primary text-white shadow-sm" : "bg-card hover:border-primary/40"}`}
              >
                <p
                  className={`text-[10px] ${date === d ? "text-white/70" : "text-muted-foreground"}`}
                >
                  {i === 0
                    ? "TODAY"
                    : new Date(d + "T12:00:00")
                        .toLocaleDateString("en", {
                          weekday: "short",
                        })
                        .toUpperCase()}
                </p>
                <p className="mt-1 text-lg font-semibold">{d.slice(-2)}</p>
                <p className="text-[10px]">
                  {new Date(d + "T12:00:00").toLocaleDateString("en", {
                    month: "short",
                  })}
                </p>
              </button>
            ))}
          </div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold">
              Warehouses · {date}{" "}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {result.data?.count ?? 0} shifts
              </span>
            </h2>
            <div className="flex gap-2">
              <Input
                type="date"
                aria-label="Shift date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(0);
                }}
              />
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-3 text-muted-foreground"
                />
                <Input
                  className="pl-9"
                  aria-label="Search warehouses"
                  placeholder="Search warehouses"
                  value={warehouse}
                  onChange={(e) => {
                    setWarehouse(e.target.value);
                    setPage(0);
                  }}
                />
              </div>
            </div>
          </div>
          {!canBook && (
            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Complete your profile, upload valid documents, and get
              administrator approval to book shifts.
            </div>
          )}
          {result.isPending ? (
            <Loading />
          ) : result.error ? (
            <ErrorState error={result.error} retry={result.refetch} />
          ) : result.data?.rows.length ? (
            <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              {result.data.rows.map((s) => (
                <ShiftCard
                  key={s.id}
                  shift={s}
                  booked={
                    !!bookings.data?.rows.some((b) => b.shift_id === s.id)
                  }
                  canBook={canBook}
                />
              ))}
            </div>
          ) : (
            <Empty
              title="No shifts on this date"
              description="Try another date or warehouse. New schedules will appear here as soon as your team publishes them."
            />
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(page + 1) * 24 >= (result.data?.count ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </>
      }
    </Localized>
  );
}
export function MyShifts() {
  const { profile } = useAuth();
  const [page, setPage] = useState(0);
  const result = useRows("bookings", {
    size: 20,
    page,
    eq: {
      worker_id: profile?.id ?? "",
    },
    order: "created_at",
    ascending: false,
  });
  const bookedShifts = useRows("shifts", {
    size: 20,
    ids: result.data?.rows.map((b) => b.shift_id) ?? [],
  });
  const shiftById = new Map(bookedShifts.data?.rows.map((s) => [s.id, s]));
  return (
    <Localized>
      {
        <>
          <PageHeading
            title="My shifts"
            description="Your confirmed schedule and booking history."
          />
          {result.isPending ? (
            <Loading />
          ) : result.error ? (
            <ErrorState error={result.error} />
          ) : result.data?.rows.length ? (
            <div className="space-y-3">
              {result.data.rows.map((b) => (
                <BookingRow
                  key={b.id}
                  booking={b}
                  shift={shiftById.get(b.shift_id)}
                />
              ))}
            </div>
          ) : (
            <Empty
              title="Your next shift is waiting"
              description="Find an available shift to start building your schedule."
            />
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(page + 1) * 20 >= (result.data?.count ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </>
      }
    </Localized>
  );
}
function BookingRow({
  booking,
  shift: s,
}: {
  booking: import("@/lib/types").Booking;
  shift?: Shift;
}) {
  const mutation = useBooking();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <Localized>
      {
        <Card className="flex flex-wrap items-center gap-4 p-5">
          <CalendarDays className="text-primary" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold">
              {s?.title ?? "Loading shift…"}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {s?.warehouse_name} · {s?.shift_date} ·{" "}
              {s?.start_time.slice(0, 5)}–{s?.end_time.slice(0, 5)}
            </p>
          </div>
          <Status value={booking.status} />
          {booking.status === "Confirmed" &&
            s &&
            s.shift_date >= taiwanDate() && (
              <Button
                variant="outline"
                size="sm"
                disabled={mutation.isPending || !canCancelBooking(s, now)}
                onClick={() =>
                  mutation.mutate({
                    shiftId: booking.shift_id,
                    cancel: true,
                  })
                }
              >
                {canCancelBooking(s, now)
                  ? "Cancel booking"
                  : "Cancellation closed"}
              </Button>
            )}
        </Card>
      }
    </Localized>
  );
}
export function Announcements() {
  const [category, setCategory] = useState(""),
    [page, setPage] = useState(0);
  const result = useRows("announcements", {
    size: 20,
    page,
    eq: category
      ? {
          category,
        }
      : {},
    order: "created_at",
    ascending: false,
  });
  return (
    <Localized>
      {
        <>
          <PageHeading
            eyebrow="STAY IN THE KNOW"
            title="The noticeboard"
            description="Company news, shift updates, and a little extra motivation."
          />
          <div className="mb-6 flex flex-wrap gap-2">
            {["", "Important", "Shift", "Bonus", "Safety"].map((c) => (
              <Button
                key={c}
                size="sm"
                variant={category === c ? "default" : "outline"}
                onClick={() => {
                  setCategory(c);
                  setPage(0);
                }}
              >
                {c || "All updates"}
              </Button>
            ))}
          </div>
          {result.isPending ? (
            <Loading />
          ) : result.error ? (
            <ErrorState error={result.error} />
          ) : result.data?.rows.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {[...result.data.rows]
                .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
                .map((a) => (
                  <Card key={a.id} className="p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <Badge className="border-orange-100 bg-orange-50 text-primary">
                        {a.category}
                      </Badge>
                      {a.is_pinned && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Pin size={12} />
                          Pinned
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight">
                      {a.title}
                    </h2>
                    <p className="my-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                      {a.content}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(a.created_at).toLocaleDateString("en", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </Card>
                ))}
            </div>
          ) : (
            <Empty title="No announcements yet" />
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(page + 1) * 20 >= (result.data?.count ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </>
      }
    </Localized>
  );
}
export function ProfilePage() {
  const result = useWorker();
  if (result.isPending) return <Loading />;
  if (result.error) return <ErrorState error={result.error} />;
  if (!result.worker)
    return (
      <Empty
        title="Worker profile missing"
        description="Ask your administrator to check your account."
      />
    );
  return (
    <Localized>
      <EmployeeProfileSetup
        worker={result.worker}
        accountSecurity={
          <Card className="p-5">
            <h2 className="mb-4 font-semibold">Account security</h2>
            <SecurityForm />
          </Card>
        }
      />
    </Localized>
  );
}
export function SecurityForm() {
  return (
    <Localized>
      {
        <RecordForm
          fields={[
            {
              key: "email",
              label: "New email (optional)",
              type: "email",
            },
            {
              key: "password",
              label: "New password (optional)",
              type: "password",
            },
          ]}
          pending={false}
          submitLabel="Update account"
          onSubmit={async (values) => {
            if (values.password && String(values.password).length < 10)
              throw new Error("Use at least 10 characters.");
            if (!values.email && !values.password)
              throw new Error("Enter a new email or password.");
            throw new Error("Account update is not connected yet (mock mode).");
          }}
        />
      }
    </Localized>
  );
}
