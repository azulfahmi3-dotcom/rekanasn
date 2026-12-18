const WIB_TIMEZONE = "Asia/Jakarta";

const wibDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: WIB_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Mengembalikan tanggal dalam format "YYYY-MM-DD" pada zona waktu Asia/Jakarta (WIB).
 * Reset harian terjadi tepat pukul 00:00 WIB sesuai spesifikasi PRD.
 */
export function getWibDateString(date: Date = new Date()): string {
  return wibDateFormatter.format(date);
}

/**
 * Mengembalikan tanggal WIB kemarin ("YYYY-MM-DD") relatif terhadap `dateWib`.
 */
export function getPreviousWibDateString(dateWib: string): string {
  const [yearStr, monthStr, dayStr] = dateWib.split("-");
  const utcMidnight = new Date(
    Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr))
  );
  utcMidnight.setUTCDate(utcMidnight.getUTCDate() - 1);
  return utcMidnight.toISOString().slice(0, 10);
}
