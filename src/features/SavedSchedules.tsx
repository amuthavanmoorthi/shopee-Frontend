import { useState } from "react";
import {
  Building2,
  CalendarDays,
  Clock,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/forms";
import { WarehouseMapLink } from "@/components/WarehouseMapLink";
import { taiwanDate } from "@/lib/utils";
import { formatDeadline } from "@/lib/registration-deadline";
import type { Shift } from "@/lib/types";

function publication(rows: Shift[]) {
  const drafts = rows.filter((s) => s.publication_status === "draft").length;
  return !rows.length
    ? "Not configured"
    : drafts === rows.length
      ? "Draft"
      : drafts
        ? "Mixed"
        : "Published";
}
export function SavedSchedules({
  rows,
  onEdit,
  initialDate,
  initialStatus = "",
}: {
  rows: Shift[];
  onEdit: (shift: Shift, focus?: boolean) => void;
  initialDate?: string;
  initialStatus?: "" | "draft";
}) {
  const today = taiwanDate();
  const [date, setDate] = useState(
    () =>
      initialDate ||
      (rows.some((s) => s.shift_date === today)
        ? today
        : [...rows]
            .sort((a, b) => a.shift_date.localeCompare(b.shift_date))
            .find((s) => s.shift_date >= today)?.shift_date ||
          rows[0]?.shift_date ||
          today),
  );
  const [month, setMonth] = useState(date.slice(0, 7));
  const [warehouse, setWarehouse] = useState("");
  const [status, setStatus] = useState(initialStatus as string);
  const [search, setSearch] = useState("");
  const dayRows = rows.filter((s) => s.shift_date === date);
  const visible = dayRows.filter(
    (s) =>
      (!warehouse || s.warehouse_name === warehouse) &&
      (!status ||
        (s.publication_status === "draft" ? "draft" : "published") ===
          status) &&
      `${s.warehouse_name} ${s.title} ${s.start_time} ${s.end_time}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const groups = [...new Set(visible.map((s) => s.warehouse_name))].sort();
  const capacity = dayRows.some((s) => s.slots_total === null)
    ? null
    : dayRows.reduce((n, s) => n + (s.slots_total ?? 0), 0);
  const registered = dayRows.reduce((n, s) => n + s.reserved_count, 0);
  const first = new Date(month + "-01T12:00:00Z");
  const days = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  function changeMonth(value: string) {
    if (!value) return;
    setMonth(value);
    setDate(value + "-01");
    setWarehouse("");
  }
  function navigate(offset: number) {
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + offset);
    changeMonth(next.toISOString().slice(0, 7));
  }
  const formatted = new Date(date + "T12:00:00Z").toLocaleDateString("en", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Taipei",
  });
  return (
    <div className="saved-schedules" id="saved-shifts">
      <div className="saved-toolbar">
        <div>
          <h2>Saved dates & shifts</h2>
          <p>
            Manage schedules, review capacity and continue unfinished drafts.
          </p>
        </div>
        <div className="saved-month-controls">
          <Button
            size="icon"
            variant="outline"
            aria-label="Previous saved month"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft size={16} />
          </Button>
          <Input
            aria-label="Saved month"
            type="month"
            value={month}
            onChange={(e) => changeMonth(e.target.value)}
          />
          <Button
            size="icon"
            variant="outline"
            aria-label="Next saved month"
            onClick={() => navigate(1)}
          >
            <ChevronRight size={16} />
          </Button>
          <Input
            aria-label="Jump to saved date"
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) {
                setDate(e.target.value);
                setMonth(e.target.value.slice(0, 7));
                setWarehouse("");
              }
            }}
          />
        </div>
      </div>
      <div className="saved-date-strip" aria-label="Saved schedule dates">
        {Array.from(
          { length: days },
          (_, i) => month + "-" + String(i + 1).padStart(2, "0"),
        ).map((value) => {
          const entries = rows.filter((s) => s.shift_date === value),
            state = publication(entries);
          return (
            <button
              key={value}
              className={`saved-date ${value === date ? "is-selected" : ""}`}
              aria-label={`Saved ${value}: ${entries.length} shifts, ${state}`}
              aria-pressed={date === value}
              ref={(node) => {
                if (node && value === date) {
                  const parent = node.parentElement;
                  if (parent)
                    parent.scrollLeft =
                      node.offsetLeft -
                      parent.offsetLeft -
                      parent.clientWidth / 2 +
                      node.clientWidth / 2;
                }
              }}
              onClick={() => {
                setDate(value);
                setWarehouse("");
              }}
            >
              {value === today && <span className="saved-today">Today</span>}
              <span>
                {new Date(value + "T12:00:00Z").toLocaleDateString("en", {
                  weekday: "short",
                  timeZone: "Asia/Taipei",
                })}
              </span>
              <strong>{Number(value.slice(-2))}</strong>
              <span>
                {first.toLocaleDateString("en", {
                  month: "short",
                  timeZone: "Asia/Taipei",
                })}
              </span>
              <small>{entries.length} shifts</small>
              <span
                className={`schedule-badge ${state === "Published" ? "is-published" : state === "Draft" ? "is-draft" : ""}`}
              >
                {state}
              </span>
            </button>
          );
        })}
      </div>
      <div className="saved-day-heading">
        <div>
          <h2>
            <CalendarDays size={20} /> {formatted}
          </h2>
          <p>
            {publication(dayRows)} ·{" "}
            {new Set(dayRows.map((s) => s.warehouse_name)).size} warehouses ·{" "}
            {dayRows.length} saved shifts
          </p>
        </div>
        {dayRows.length > 0 && (
          <Button disabled={date < today} onClick={() => onEdit(dayRows[0])}>
            <Pencil size={15} />
            {date < today ? "Past date" : "Edit day"}
          </Button>
        )}
      </div>
      <div className="saved-day-metrics">
        <span>
          <Building2 size={17} />
          <strong>
            {new Set(dayRows.map((s) => s.warehouse_name)).size}
          </strong>{" "}
          warehouses
        </span>
        <span>
          <Clock size={17} />
          <strong>{dayRows.length}</strong> shifts
        </span>
        <span>
          <Users size={17} />
          <strong>
            {registered} / {capacity ?? "ND"}
          </strong>{" "}
          registered / capacity
        </span>
      </div>
      <div className="saved-filters">
        <Input
          aria-label="Search saved shifts"
          placeholder="Search warehouse, shift or time"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Saved warehouse filter"
          value={warehouse}
          onChange={(e) => setWarehouse(e.target.value)}
        >
          <option value="">All warehouses</option>
          {[...new Set(dayRows.map((s) => s.warehouse_name))]
            .sort()
            .map((name) => (
              <option key={name}>{name}</option>
            ))}
        </Select>
        <Select
          label="Saved publication filter"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All publication states</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </Select>
        <span>
          {visible.length} of {dayRows.length} shifts shown
        </span>
      </div>
      {!visible.length && (
        <div className="schedule-empty">
          <CalendarDays size={32} />
          <h3>
            {dayRows.length
              ? "No shifts match your filters"
              : "No saved shifts on this date"}
          </h3>
          <p>
            {dayRows.length
              ? "Change or clear the filters to see saved records."
              : "Use the Calendar tab to configure this date."}
          </p>
        </div>
      )}
      {groups.map((name) => {
        const items = visible.filter((s) => s.warehouse_name === name);
        return (
          <section
            className="saved-warehouse"
            key={name}
            aria-label={`Saved ${name}`}
          >
            <header>
              <div>
                <Building2 size={23} />
                <div>
                  <h3>{name}</h3>
                  <p>
                    {items.length} matching shifts · {publication(items)}
                  </p>
                </div>
              </div>
              <WarehouseMapLink url={items[0].google_map_url} />
            </header>
            <div className="saved-shift-grid">
              {items.map((s) => {
                const draft = s.publication_status === "draft",
                  closed =
                    !!s.booking_deadline &&
                    Date.parse(s.booking_deadline) < Date.now();
                const remaining =
                  s.slots_total === null
                    ? null
                    : Math.max(0, s.slots_total - s.reserved_count);
                const state =
                  s.status === "Completed"
                    ? "Completed"
                    : date < today
                      ? "Past date"
                      : draft
                        ? "Not published"
                        : closed
                          ? "Registration closed"
                          : s.status === "Full" || remaining === 0
                            ? "Full"
                            : "Open";
                return (
                  <article key={s.id} className="saved-shift-card">
                    <div className="saved-card-top">
                      <span
                        className={`schedule-badge ${draft ? "is-draft" : "is-published"}`}
                      >
                        {draft ? "Draft" : "Published"}
                      </span>
                      <span
                        className={`schedule-badge ${state === "Open" ? "is-published" : ""}`}
                      >
                        {state}
                      </span>
                    </div>
                    <p className="saved-shift-time">
                      <Clock size={16} />
                      {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
                    </p>
                    {s.end_time <= s.start_time && (
                      <span className="schedule-next-day">Ends next day</span>
                    )}
                    <div className="saved-counts">
                      <span>
                        Registered / capacity
                        <strong>
                          {s.reserved_count} / {s.slots_total ?? "ND"}
                        </strong>
                      </span>
                      <span>
                        Remaining<strong>{remaining ?? "ND"}</strong>
                      </span>
                    </div>
                    <p className="saved-deadline">
                      Deadline:{" "}
                      <strong>
                        {s.booking_deadline
                          ? formatDeadline(s.booking_deadline)
                          : "Not configured"}
                      </strong>
                    </p>
                    <details className="saved-shift-details">
                      <summary>Pay, bonuses & instructions</summary>
                      <p>
                        <strong>NT$ {s.hourly_rate.toLocaleString()}/hr</strong>
                      </p>
                      <div className="saved-bonus-chips">
                        {Object.entries(s.bonuses).map(([hours, value]) => (
                          <span key={hours}>
                            {hours}h: {value}
                          </span>
                        ))}
                      </div>
                      {!Object.keys(s.bonuses).length && <p>No bonus</p>}
                      {s.bonus_notes && <p>{s.bonus_notes}</p>}
                      {s.notes && <p>{s.notes}</p>}
                    </details>
                    <Button
                      variant="outline"
                      disabled={date < today}
                      onClick={() => onEdit(s, true)}
                    >
                      {date < today
                        ? "Past date"
                        : draft
                          ? "Resume draft"
                          : "View / edit shift"}
                      <ChevronRight size={14} />
                    </Button>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
