export function formatDate(value, options = {}) {
  if (!value) return "";
  const date = new Date(value.length === 10 ? `${value}T12:00:00+06:00` : value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka", ...options });
}
export function eventStatus(value) {
  if (!value) return "past";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const date = String(value).slice(0, 10);
  return date < today ? "past" : date === today ? "today" : "upcoming";
}
