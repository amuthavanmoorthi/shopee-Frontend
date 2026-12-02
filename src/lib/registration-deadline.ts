/** Registration dates include the entire chosen calendar day in Taipei. */
export function deadlineAtEndOfDay(date: string): string {
  return new Date(`${date}T23:59:59.999+08:00`).toISOString();
}

export function deadlineDate(timestamp: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

/** Convert an explicitly chosen Taipei date and minute to a UTC timestamp. */
export function deadlineAtTime(
  date: string,
  time: string,
  workDate?: string,
): string {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    throw new Error("Choose a valid deadline date and time.");
  }
  const value = new Date(`${date}T${time}:00+08:00`);
  if (
    !Number.isFinite(value.getTime()) ||
    deadlineDate(value.toISOString()) !== date
  ) {
    throw new Error("Choose a valid deadline date and time.");
  }
  if (workDate && date > workDate) {
    throw new Error("Deadline must be on or before the work date.");
  }
  return value.toISOString();
}

export function deadlineTime(timestamp: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}

export function formatDeadline(timestamp: string): string {
  return `${deadlineDate(timestamp)} · ${deadlineTime(timestamp)}`;
}

export function copyDeadlineByDays(timestamp: string, days: number): string {
  return new Date(Date.parse(timestamp) + days * 86400000).toISOString();
}

export function deadlineDayOffset(
  shiftDate: string,
  closingDate: string,
): number {
  return Math.round(
    (Date.parse(closingDate) - Date.parse(shiftDate)) / 86400000,
  );
}

export function copiedDeadline(shiftDate: string, offset: number): string {
  const date = new Date(Date.parse(shiftDate) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
  return deadlineAtEndOfDay(date);
}
