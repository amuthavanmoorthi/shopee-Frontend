import { toast } from "sonner";

// Shown for actions that need a backend service which does not exist yet.
export function notConnected(feature: string) {
  toast.info(`${feature} is not connected yet (mock mode).`);
}
