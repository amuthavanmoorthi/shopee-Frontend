import { Localized } from "@/lib/locale";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
export function Loading() {
  return (
    <Localized>
      {
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="animate-spin" size={18} />
          Loading your workspace…
        </div>
      }
    </Localized>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: Error;
  retry?: () => unknown;
}) {
  return (
    <Localized>
      {
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <div className="mb-2 flex items-center gap-2 font-semibold text-red-800">
            <AlertCircle size={18} />
            We couldn’t load this information
          </div>
          <p className="mb-3 text-sm text-red-700">{error.message}</p>
          {retry && (
            <Button variant="outline" size="sm" onClick={() => retry()}>
              Try again
            </Button>
          )}
        </div>
      }
    </Localized>
  );
}
export function Empty({
  title = "Nothing here yet",
  description = "New information will appear here when it is available.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Localized>
      {
        <div className="flex flex-col items-center p-10 text-center">
          <span className="mb-3 rounded-xl bg-muted p-3 text-muted-foreground">
            <Inbox size={22} />
          </span>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
      }
    </Localized>
  );
}
