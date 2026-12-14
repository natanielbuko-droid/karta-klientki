/** Formatowanie dat i nazw w polskiej strefie czasowej. */
const TZ = "Europe/Warsaw";

export function formatDate(iso: string | Date) {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function formatDateTime(iso: string | Date) {
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(iso: string | Date) {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatWeekday(iso: string | Date) {
  return new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

export function fullName(c: { first_name: string; last_name: string }) {
  return `${c.first_name} ${c.last_name}`.trim();
}

export function initials(c: { first_name: string; last_name: string }) {
  return `${c.first_name[0] ?? ""}${c.last_name[0] ?? ""}`.toUpperCase();
}

/**
 * Zamienia lokalną datę i godzinę z pól <input type="date"> / <input type="time">
 * (czas warszawski) na ISO UTC. Uwzględnia czas letni/zimowy.
 */
export function warsawLocalToIso(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  // Zgadujemy UTC, sprawdzamy jaka to godzina w Warszawie i korygujemy przesunięcie.
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asWarsaw = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  const offset = asWarsaw - guess;
  return new Date(guess - offset).toISOString();
}

/** Odwrotność: ISO → { date: "RRRR-MM-DD", time: "GG:MM" } w czasie warszawskim. */
export function isoToWarsawLocal(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}
