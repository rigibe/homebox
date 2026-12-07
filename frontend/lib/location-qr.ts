export function locationIdFromQR(value: string, origin: string): string | null {
  if ([...value].some(char => char.charCodeAt(0) <= 32 || char === "\\")) return null;
  if (value.startsWith("//")) return null;
  try {
    const url = value.startsWith("/") ? new URL(value, origin) : new URL(value);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return null;
    const match = /^\/(?:location|l)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(
      url.pathname
    );
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}
