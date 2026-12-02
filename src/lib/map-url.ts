export function normalizeMapUrl(value: unknown): string {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const message =
    "Enter a valid http:// or https:// map link, or leave it blank.";
  if (text.length > 2048) throw new Error(message);
  const candidate = /^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}([:/?#]|$)/i.test(text)
    ? `https://${text}`
    : text;
  try {
    const url = new URL(candidate);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !url.hostname ||
      url.username ||
      url.password
    )
      throw new Error(message);
    return url.href;
  } catch {
    throw new Error(message);
  }
}
export function mapUrlError(value: unknown): string {
  try {
    normalizeMapUrl(value);
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : "Enter a valid map link.";
  }
}
export function safeGoogleMapUrl(value: unknown): string | undefined {
  try {
    const url = new URL(normalizeMapUrl(value));
    const host = url.hostname.toLowerCase();
    const valid =
      host === "maps.app.goo.gl" ||
      (host === "goo.gl" && url.pathname.startsWith("/maps/")) ||
      ["maps.google.com", "maps.google.com.tw", "maps.google.tw"].includes(
        host,
      ) ||
      ([
        "google.com",
        "www.google.com",
        "google.com.tw",
        "www.google.com.tw",
        "google.tw",
        "www.google.tw",
      ].includes(host) &&
        /^\/maps(?:\/|$)/.test(url.pathname));
    return url.protocol === "https:" && valid ? url.href : undefined;
  } catch {
    return undefined;
  }
}
