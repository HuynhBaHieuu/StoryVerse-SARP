const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
];

/** "3 giờ trước", "hôm qua"… */
export function timeAgo(iso: string) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [unit, sec] of UNITS) {
    if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), unit);
  }
  return rtf.format(0, 'minute');
}

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('vi', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  );

export const formatNumber = (n: number) => new Intl.NumberFormat('vi').format(n);

export const formatVnd = (n: number) =>
  new Intl.NumberFormat('vi', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(n);

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
