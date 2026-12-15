/**
 * تبدیل و کار با تاریخ شمسی (هجری خورشیدی) — الگوریتم استاندارد جلالی
 */

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;

export const J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
export const J_WEEK = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
export const J_WEEK_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

function jalCal(jy, withoutLeap) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;
  let leap = 0;

  for (let i = 1; i < bl; i += 1) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (!withoutLeap) {
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
  }
  return { leap, gy, march };
}

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy, jm, jd) {
  const r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  let gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy, false);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm;
  let jd;

  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

/** تاریخ میلادی → شمسی */
export function toJalali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
/** تاریخ شمسی → میلادی */
export function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }

/** امروز به شمسی */
export function today() {
  const n = new Date();
  return toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

/** تعداد روزهای یک ماه شمسی */
export function monthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jalCal(jy, false).leap === 0 ? 30 : 29;
}

/** روز هفته شمسی: ۰ = شنبه */
export function weekDay(jy, jm, jd) {
  const g = toGregorian(jy, jm, jd);
  return (new Date(g.gy, g.gm - 1, g.gd).getDay() + 1) % 7;
}

const pad = (n) => (n < 10 ? '0' + n : '' + n);

/** خروجی استاندارد رشته‌ای: 1404/09/23 */
export function fmt(jy, jm, jd) {
  if (typeof jy === 'object' && jy !== null) return `${jy.jy}/${pad(jy.jm)}/${pad(jy.jd)}`;
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

/** امروز به شکل رشته 1404/09/23 */
export function todayStr() { return fmt(today()); }

/** رشته 1404/09/23 → آبجکت */
export function parse(str) {
  if (!str) return null;
  const p = String(str).trim().split(/[\/\-.]/).map((x) => parseInt(x, 10));
  if (p.length < 3 || p.some((x) => isNaN(x))) return null;
  return { jy: p[0], jm: p[1], jd: p[2] };
}

/** اعتبارسنجی رشته تاریخ شمسی */
export function valid(str) {
  const d = parse(str);
  if (!d) return false;
  if (d.jm < 1 || d.jm > 12) return false;
  if (d.jd < 1 || d.jd > monthLength(d.jy, d.jm)) return false;
  return true;
}

/** افزودن روز به تاریخ شمسی */
export function addDays(str, days) {
  const d = parse(str);
  const g = toGregorian(d.jy, d.jm, d.jd);
  const dt = new Date(g.gy, g.gm - 1, g.gd);
  dt.setDate(dt.getDate() + days);
  const j = toJalali(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  return fmt(j);
}

/** اختلاف روز بین دو تاریخ شمسی */
export function diffDays(a, b) {
  const da = parse(a);
  const db = parse(b);
  return j2d(db.jy, db.jm, db.jd) - j2d(da.jy, da.jm, da.jd);
}

/** کلید ماه شمسی: 1404-09 */
export function monthKey(str) {
  const d = typeof str === 'string' ? parse(str) : str;
  return `${d.jy}-${pad(d.jm)}`;
}

/** کلید ماه از روی آبجکت تاریخ */
export function monthKeyOf(jy, jm) { return `${jy}-${pad(jm)}`; }

/** 1404-09 → «آذر ۱۴۰۴» */
export function monthLabel(key) {
  const [y, m] = String(key).split('-').map((x) => parseInt(x, 10));
  return `${J_MONTHS[m - 1]} ${toFa(y)}`;
}

/** فهرست ماه‌های بین دو کلید ماه (شامل هر دو سر) */
export function monthsBetween(startKey, endKey) {
  const [sy, sm] = String(startKey).split('-').map(Number);
  const [ey, em] = String(endKey).split('-').map(Number);
  const out = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    out.push(monthKeyOf(y, m));
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** نمایش تاریخ کامل: «دوشنبه ۲۳ آذر ۱۴۰۴» */
export function longDate(str) {
  const d = typeof str === 'string' ? parse(str) : str;
  if (!d) return '—';
  return `${J_WEEK[weekDay(d.jy, d.jm, d.jd)]} ${toFa(d.jd)} ${J_MONTHS[d.jm - 1]} ${toFa(d.jy)}`;
}

/** اعداد لاتین → فارسی */
export function toFa(input) {
  const fa = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => fa[+d]);
}

/** اعداد فارسی/عربی → لاتین */
export function toEn(input) {
  return String(input)
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

/** ساعت و دقیقه فعلی به فارسی */
export function clockNow() {
  const n = new Date();
  return `${toFa(pad(n.getHours()))}:${toFa(pad(n.getMinutes()))}`;
}
