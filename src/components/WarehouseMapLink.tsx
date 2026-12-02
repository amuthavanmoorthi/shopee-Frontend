import { MapPin } from "lucide-react";
import { safeGoogleMapUrl } from "@/lib/map-url";
import { useLocale } from "@/lib/locale";
export function WarehouseMapLink({ url }: { url?: string }) {
  const safe = safeGoogleMapUrl(url);
  const { language } = useLocale();
  return safe ? (
    <a
      className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted"
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MapPin size={14} />
      {language === "zh" ? "在 Google 地圖查看" : "View on Google Maps"}
    </a>
  ) : (
    <span className="text-xs text-muted-foreground">
      {language === "zh" ? "尚未提供位置" : "Location unavailable"}
    </span>
  );
}
