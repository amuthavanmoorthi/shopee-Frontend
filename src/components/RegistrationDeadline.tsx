import { useEffect, useState } from "react";
import { AlarmClock } from "lucide-react";
import { formatDeadline } from "@/lib/registration-deadline";
import { shiftStart } from "@/lib/shift-rules";
import type { Shift } from "@/lib/types";

export function RegistrationDeadline({ shift }: { shift: Shift }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const cutoff = shift.booking_deadline ? Date.parse(shift.booking_deadline) : shiftStart(shift);
  const closed = cutoff <= now;
  const urgent = !closed && cutoff - now <= 24 * 60 * 60 * 1000;
  return (
    <div className={`registration-deadline${urgent ? " registration-deadline--urgent" : ""}${closed ? " registration-deadline--closed" : ""}`}>
      <AlarmClock size={16} aria-hidden="true" className="shrink-0" />
      <span>
        <strong className="block">{closed ? "Registration closed" : urgent ? "Closing soon ? registration deadline" : "Registration deadline"}</strong>
        <span>{shift.booking_deadline ? formatDeadline(shift.booking_deadline) : `${shift.shift_date} ? ${shift.start_time.slice(0, 5)}`}</span>
      </span>
    </div>
  );
}
