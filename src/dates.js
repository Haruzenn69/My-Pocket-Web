const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const LONG_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const numberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

/**
 * Normalizes a value to a `yyyy-MM-dd` string. Returns null when the value is
 * not a valid date. ISO timestamps keep only their date part, which matches how
 * the Flutter app serializes dates.
 */
export function parseIsoDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function splitDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

/** e.g. "3 Des 2026" */
export function shortDate(iso) {
  const { year, month, day } = splitDate(iso);
  return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
}

/** e.g. "3 Desember 2026" */
export function longDate(iso) {
  const { year, month, day } = splitDate(iso);
  return `${day} ${LONG_MONTHS[month - 1]} ${year}`;
}

/** e.g. "3 Des 2026 s/d 2 Jan 2027" */
export function dateRange(start, end) {
  return `${shortDate(start)} s/d ${shortDate(end)}`;
}

/** e.g. "Rp 1.250.000" */
export function rupiah(amount) {
  return `Rp ${numberFormat.format(Math.round(Number(amount) || 0))}`;
}

export function localIsoToday(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
