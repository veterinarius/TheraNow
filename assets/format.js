/* TheraNah: Anzeige-Helfer für Datum, Uhrzeit, Preis und Entfernung (immer in Europe/Berlin)
   und sicheres Erzeugen von HTML-Elementen. Daten aus der Datenbank nie per innerHTML einsetzen,
   sondern mit el(), das Texte als Text behandelt. */

const TZ = 'Europe/Berlin';

const fmt = (options) => new Intl.DateTimeFormat('de-DE', { timeZone: TZ, ...options });
const fmtTime = fmt({ hour: '2-digit', minute: '2-digit' });
const fmtDayMonth = fmt({ day: '2-digit', month: '2-digit' });
const fmtWeekdayDate = fmt({ weekday: 'long', day: '2-digit', month: '2-digit' });
const fmtFullDate = fmt({ weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtIsoDay = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** "14:00" */
export const time = (iso) => fmtTime.format(new Date(iso));
/** "30.12." */
export const dayMonth = (iso) => fmtDayMonth.format(new Date(iso));
/** "Dienstag, 30.12." */
export const weekdayDate = (iso) => fmtWeekdayDate.format(new Date(iso));
/** "Dienstag, 30.12.2026" */
export const fullDate = (iso) => fmtFullDate.format(new Date(iso));
/** "28.12.2026" */
const fmtShortDate = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' });
export const shortDate = (iso) => fmtShortDate.format(new Date(iso));

/** Kalendertag in Berlin als "2026-12-30". */
export const dayKey = (iso) => fmtIsoDay.format(new Date(iso));

/** Heutiges Datum in Berlin plus offset Tage, als "2026-12-30". */
export function berlinToday(offsetDays = 0) {
  const [y, m, d] = fmtIsoDay.format(new Date()).split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + offsetDays, 12));
  return date.toISOString().slice(0, 10);
}

/** "Heute", "Morgen" oder "Freitag, 02.01." */
export function dayLabel(iso) {
  const key = dayKey(iso);
  if (key === berlinToday(0)) return 'Heute';
  if (key === berlinToday(1)) return 'Morgen';
  return weekdayDate(iso);
}

/** Minuten zwischen zwei Zeitpunkten. */
export const minutesBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 60000);

/** 7900 → "79 €", 6950 → "69,50 €" */
export function price(cents) {
  const euros = cents / 100;
  return new Intl.NumberFormat('de-DE', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(euros) ? 0 : 2
  }).format(euros);
}

/** 1.4 → "1,4 km" */
export const km = (value) => value == null ? '' : `${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 }).format(value)} km`;

/** "Termin" / "Termine" */
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Element bauen: el('p', { class: 'x', dataset: { id } }, 'Text', el('span', {}, '…')). Texte bleiben Text. */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

/** Kalenderdatei (.ics) für einen Termin herunterladen. Zeiten in UTC, damit jeder Kalender sie richtig umrechnet. */
export function downloadIcs({ id, startsAt, endsAt, title, location, description }) {
  const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escape = (text = '') => String(text).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TheraNah//Terminbuchung//DE',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${id}@theranow`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(startsAt)}`,
    `DTEND:${stamp(endsAt)}`,
    `SUMMARY:${escape(title)}`,
    `LOCATION:${escape(location)}`,
    `DESCRIPTION:${escape(description)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const link = el('a', { href: url, download: 'theranow-termin.ics' });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
