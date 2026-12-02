export function ScheduleLegend({
  draft = false,
  worker = false,
}: {
  draft?: boolean;
  worker?: boolean;
}) {
  const items = [
    ["schedule-published", "Published"],
    ["schedule-filling", "Filling fast"],
    ["schedule-full", "Full"],
    ...(draft ? [["schedule-draft", "Draft"]] : []),
  ];
  return (
    <div className="mt-4 space-y-2 text-xs text-muted-foreground">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {items.map(([color, label]) => (
          <span key={color} className="flex items-center gap-2">
            <span
              className={`size-3 rounded-full border ${color}`}
              aria-hidden="true"
            />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-2">
          <span
            className={`size-3 rounded border-2 ${worker ? "border-orange-500" : "border-blue-600"}`}
            aria-hidden="true"
          />
          Selected
        </span>
      </div>
      <p>
        Filling fast: at least one shift is 80% booked. Full: all published
        shifts have no places left.
      </p>
    </div>
  );
}
