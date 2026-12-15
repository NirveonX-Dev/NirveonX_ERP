// Date helpers for "YYYY-MM-DD" strings (how the ERP stores calendar dates).
// Everything is done in UTC so a date never shifts by a day across time zones.

const INTERNSHIP_DAYS = 90;

function isDateString(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// "2026-12-15" -> "15 December 2026" (for certificates and emails)
function formatLong(dateStr) {
  if (!isDateString(dateStr)) return dateStr || "";
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

module.exports = { INTERNSHIP_DAYS, isDateString, addDays, today, formatLong };
