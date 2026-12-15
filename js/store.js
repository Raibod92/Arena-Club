/**
 * هسته داده و منطق کسب‌وکار باشگاه
 * تمام وضعیت برنامه در localStorage و فایل‌ها در IndexedDB نگهداری می‌شوند.
 */

import * as J from './jalali.js';
import { deleteFile } from './db.js';

const STATE_KEY = 'arena_club_state_v1';
const SESSION_KEY = 'arena_club_session_v1';

/** آیتم‌های نرم‌افزار تحلیل عملکرد */
export const ANALYSIS_METRICS = [
  { key: 'speed', label: 'سرعت بیشینه', unit: 'کیلومتر/ساعت', max: 40, icon: 'bolt' },
  { key: 'distance', label: 'مسافت طی‌شده', unit: 'کیلومتر', max: 12, icon: 'route' },
  { key: 'sprint', label: 'تعداد اسپرینت', unit: 'تکرار', max: 60, icon: 'bolt' },
  { key: 'passAcc', label: 'دقت پاس', unit: 'درصد', max: 100, icon: 'target' },
  { key: 'shotAcc', label: 'دقت شوت', unit: 'درصد', max: 100, icon: 'target' },
  { key: 'heart', label: 'ضربان قلب میانگین', unit: 'ضربه/دقیقه', max: 200, icon: 'heart' },
  { key: 'vo2', label: 'VO2max', unit: 'میلی‌لیتر/کیلوگرم/دقیقه', max: 70, icon: 'lungs' },
  { key: 'agility', label: 'چابکی (زمان)', unit: 'ثانیه', max: 20, icon: 'clock' },
];

export const ACTIVITY_TYPES = [
  'تمرین گروهی', 'تمرین انفرادی', 'بدنسازی', 'بازی تدارکاتی', 'ریکاوری', 'فیزیوتراپی', 'تمرین تاکتیکی',
];

export const ACTIVITY_INTENSITY = ['سبک', 'متوسط', 'سنگین', 'بسیار سنگین'];

export const CLUB_INFO = {
  name: 'باشگاه آرنا',
  latin: 'ARENA SPORTS CLUB',
  sport: 'فوتبال — رده نوجوانان',
};

export const state = {
  settings: null,
  players: [],
  attendance: {},
  attendanceSessions: [],
  dailyPlans: [],
  activities: [],
  reports: [],
  tuition: {},
  annualPlans: {},
  messages: [],
  log: [],
};

export let session = null;

/* ─────────── ابزار کمکی ─────────── */

export function uid(prefix = 'id') {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function save() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('ذخیره وضعیت با خطا مواجه شد', e);
  }
}

export function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(STATE_KEY);
  } catch (e) { /* بی‌اهمیت */ }

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      Object.keys(state).forEach((k) => {
        if (parsed[k] !== undefined) state[k] = parsed[k];
      });
    } catch (e) {
      console.warn('وضعیت ذخیره‌شده خراب بود، بازنشانی شد', e);
      seed();
      return;
    }
    if (!state.settings) seed();
  } else {
    seed();
  }
  recalcAccounts(true);
}

export function resetAll() {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(SESSION_KEY);
  seed();
  recalcAccounts(true);
  save();
}

/* ─────────── تنظیمات ─────────── */

export function settings() { return state.settings; }

export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  save();
}

/* ─────────── سشن و احراز هویت ─────────── */

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    session = raw ? JSON.parse(raw) : null;
  } catch (e) {
    session = null;
  }
  return session;
}

/** ذخیره سشن — با remember=false فقط تا بستن مرورگر معتبر است */
export function setSession(s, remember = true) {
  session = s;
  if (s) {
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
      localStorage.removeItem(SESSION_KEY);
    }
  } else {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function loginManager(username, password) {
  const s = state.settings;
  if (String(username).trim().toLowerCase() !== String(s.managerUser).toLowerCase()) {
    return { ok: false, message: 'نام کاربری مدیر نامعتبر است.' };
  }
  if (String(password) !== String(s.managerPass)) {
    return { ok: false, message: 'رمز عبور اختصاصی مدیر نادرست است.' };
  }
  return { ok: true, session: { role: 'manager' } };
}

export function loginPlayer(nationalId, password) {
  const p = findPlayerByNationalId(nationalId);
  if (!p) return { ok: false, message: 'بازیکنی با این کد ملی ثبت نشده است.' };
  if (String(password) !== String(p.password)) {
    return { ok: false, message: 'رمز عبور اختصاصی نادرست است.' };
  }
  if (p.active === false) {
    return {
      ok: false,
      blocked: true,
      message: 'حساب کاربری شما به دلیل عدم پرداخت شهریه (بیش از دو ماه) غیرفعال شده است. برای فعال‌سازی با مدیر باشگاه تماس بگیرید.',
    };
  }
  return { ok: true, session: { role: 'player', playerId: p.id } };
}

export function changeManagerPassword(newPass) {
  state.settings.managerPass = String(newPass);
  save();
}

/* ─────────── بازیکنان ─────────── */

export function players() {
  return [...state.players].sort((a, b) => a.name.localeCompare(b.name, 'fa'));
}

export function getPlayer(id) { return state.players.find((p) => p.id === id) || null; }

export function findPlayerByNationalId(nid) {
  const clean = J.toEn(String(nid || '')).replace(/\D/g, '');
  return state.players.find((p) => p.nationalId === clean) || null;
}

function makePassword() {
  let pass = '';
  let guard = 0;
  do {
    pass = String(Math.floor(100000 + Math.random() * 899999));
    guard += 1;
  } while (state.players.some((p) => p.password === pass) && guard < 50);
  return pass;
}

export function addPlayer(data) {
  const now = J.todayStr();
  const player = {
    id: uid('p'),
    name: (data.name || '').trim(),
    fatherName: (data.fatherName || '').trim(),
    nationalId: J.toEn(String(data.nationalId || '')).replace(/\D/g, ''),
    birthDate: data.birthDate || '',
    address: (data.address || '').trim(),
    phone: (data.phone || '').trim(),
    insuranceDate: data.insuranceDate || '',
    position: data.position || 'هافبک',
    registerDate: data.registerDate || now,
    joinedMonth: J.monthKey(data.registerDate || now),
    monthlyFee: Number(data.monthlyFee) || state.settings.monthlyFee,
    password: makePassword(),
    active: true,
    note: '',
    photo: data.photo || '',
    createdAt: now,
  };
  state.players.push(player);
  logEvent('player', `بازیکن «${player.name}» ثبت‌نام شد`);
  save();
  recalcAccounts();
  return player;
}

export function updatePlayer(id, patch) {
  const p = getPlayer(id);
  if (!p) return null;
  Object.assign(p, patch);
  if (patch.registerDate) p.joinedMonth = J.monthKey(patch.registerDate);
  save();
  recalcAccounts();
  return p;
}

export function removePlayer(id) {
  const p = getPlayer(id);
  if (!p) return;
  state.players = state.players.filter((x) => x.id !== id);
  state.dailyPlans = state.dailyPlans.filter((x) => x.playerId !== id);
  state.activities = state.activities.filter((x) => x.playerId !== id);
  state.reports = state.reports.filter((x) => x.playerId !== id);
  state.messages = state.messages.filter((x) => x.playerId !== id);
  state.attendanceSessions.forEach((s) => { delete state.attendance[s][id]; });
  delete state.tuition[id];
  delete state.annualPlans[id];
  logEvent('player', `بازیکن «${p.name}» حذف شد`);
  save();
}

/* ─────────── رویدادها ─────────── */

export function logEvent(kind, text) {
  state.log.unshift({ id: uid('l'), kind, text, at: new Date().toISOString(), date: J.todayStr() });
  state.log = state.log.slice(0, 80);
}

export function events(limit = 8) { return state.log.slice(0, limit); }

/* ─────────── حضور و غیاب ─────────── */

export function attendanceSessions() {
  return [...state.attendanceSessions].sort((a, b) => (a < b ? 1 : -1));
}

export function attendanceFor(date) {
  if (!state.attendance[date]) state.attendance[date] = {};
  return state.attendance[date];
}

export function setAttendance(date, playerId, status) {
  if (!state.attendanceSessions.includes(date)) {
    state.attendanceSessions.push(date);
    state.attendanceSessions.sort((a, b) => (a < b ? 1 : -1));
  }
  if (!state.attendance[date]) state.attendance[date] = {};
  if (status === null) delete state.attendance[date][playerId];
  else state.attendance[date][playerId] = status;
  save();
}

export function attendAll(date, list) {
  if (!state.attendanceSessions.includes(date)) state.attendanceSessions.push(date);
  state.attendanceSessions.sort((a, b) => (a < b ? 1 : -1));
  state.attendance[date] = {};
  list.forEach((p) => { state.attendance[date][p.id] = 'present'; });
  save();
}

export function clearAttendance(date) {
  state.attendance[date] = {};
  state.attendanceSessions = state.attendanceSessions.filter((d) => d !== date);
  save();
}

export function absentees(date) {
  const rec = state.attendance[date] || {};
  return players().filter((p) => rec[p.id] === 'absent');
}

export function attendanceSummary(playerId) {
  let present = 0;
  let absent = 0;
  state.attendanceSessions.forEach((d) => {
    const st = (state.attendance[d] || {})[playerId];
    if (st === 'present') present += 1;
    if (st === 'absent') absent += 1;
  });
  const total = present + absent;
  return { present, absent, total, percent: total ? Math.round((present / total) * 100) : 0 };
}

export function attendanceOfPlayer(playerId) {
  const map = {};
  state.attendanceSessions.forEach((d) => {
    const st = (state.attendance[d] || {})[playerId];
    if (st) map[d] = st;
  });
  return map;
}

export function todayAttendanceStat() {
  const date = J.todayStr();
  const rec = state.attendance[date] || {};
  const list = players();
  const present = list.filter((p) => rec[p.id] === 'present').length;
  const absent = list.filter((p) => rec[p.id] === 'absent').length;
  return { date, present, absent, marked: present + absent, total: list.length, record: rec };
}

/* ─────────── برنامه روزانه ─────────── */

export function dailyPlans(playerId) {
  return state.dailyPlans
    .filter((x) => !playerId || x.playerId === playerId)
    .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
}

export function addDailyPlan(playerId, plan) {
  const item = {
    id: uid('dp'),
    playerId,
    date: plan.date,
    title: plan.title || 'تمرین روزانه',
    desc: plan.desc || '',
    exercises: plan.exercises || [],
    files: plan.files || [],
    sent: plan.sent !== false,
    createdAt: new Date().toISOString(),
  };
  state.dailyPlans.push(item);
  const p = getPlayer(playerId);
  if (item.sent) {
    sendMessage({
      playerId,
      audience: 'player',
      kind: 'plan',
      title: `برنامه تمرینی ${J.longDate(item.date)}`,
      body: `مربی برای شما برنامه «${item.title}» ثبت کرد.${item.desc ? ' توضیح: ' + item.desc : ''}`,
    });
  }
  logEvent('plan', `برنامه روزانه «${item.title}» برای ${p ? p.name : 'بازیکن'} ثبت شد`);
  save();
  return item;
}

export function removeDailyPlan(id) {
  const item = state.dailyPlans.find((x) => x.id === id);
  if (!item) return;
  item.files.forEach((f) => deleteFile(f));
  state.dailyPlans = state.dailyPlans.filter((x) => x.id !== id);
  save();
}

/* ─────────── ثبت فعالیت روزانه ─────────── */

export function activities(filter = {}) {
  return state.activities
    .filter((a) => (!filter.playerId || a.playerId === filter.playerId) && (!filter.date || a.date === filter.date))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1));
}

export function addActivity(data) {
  const item = {
    id: uid('act'),
    playerId: data.playerId,
    date: data.date,
    type: data.type,
    title: data.title || '',
    desc: data.desc || '',
    minutes: Number(data.minutes) || 0,
    intensity: data.intensity || 'متوسط',
    calories: Number(data.calories) || 0,
    score: Number(data.score) || 0,
    files: data.files || [],
    createdAt: new Date().toISOString(),
  };
  state.activities.push(item);
  const p = getPlayer(data.playerId);
  logEvent('activity', `فعالیت «${item.type}» برای ${p ? p.name : 'بازیکن'} ثبت شد`);
  save();
  return item;
}

export function removeActivity(id) {
  state.activities = state.activities.filter((x) => x.id !== id);
  save();
}

/* ─────────── گزارش روزانه ─────────── */

export function reports(filter = {}) {
  return state.reports
    .filter((r) => (!filter.playerId || r.playerId === filter.playerId) && (!filter.type || r.type === filter.type))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.createdAt < b.createdAt ? 1 : -1));
}

export function addReport(data) {
  const item = {
    id: uid('rep'),
    playerId: data.playerId,
    date: data.date,
    type: data.type, // manager | analysis
    title: data.title || (data.type === 'manager' ? 'یادداشت مربی' : 'تحلیل نرم‌افزاری'),
    text: data.text || '',
    rating: Number(data.rating) || 0,
    metrics: data.metrics || null,
    source: data.source || '',
    files: data.files || [],
    sent: data.sent !== false,
    createdAt: new Date().toISOString(),
  };
  state.reports.push(item);
  const p = getPlayer(data.playerId);
  if (item.sent) {
    sendMessage({
      playerId: data.playerId,
      audience: 'player',
      kind: 'report',
      title: `${item.type === 'manager' ? 'گزارش مربی' : 'گزارش تحلیل عملکرد'} ${J.longDate(item.date)}`,
      body: item.type === 'manager'
        ? `مربی برای شما یادداشت تحلیلی ثبت کرد.${item.text ? ' «' + item.text.slice(0, 90) + '…»' : ''}`
        : `نتیجه تحلیل نرم‌افزاری عملکرد شما آماده است${item.metrics ? ` — امتیاز کل: ${overallScore(item.metrics)} از ۱۰۰` : ''}.`,
    });
  }
  logEvent('report', `گزارش ${item.type === 'manager' ? 'مربی' : 'تحلیلی'} برای ${p ? p.name : 'بازیکن'} ثبت شد`);
  save();
  return item;
}

export function removeReport(id) {
  state.reports = state.reports.filter((x) => x.id !== id);
  save();
}

/** امتیاز کل ۰ تا ۱۰۰ بر اساس آیتم‌های تحلیل */
export function overallScore(metrics) {
  if (!metrics) return 0;
  let sum = 0;
  let count = 0;
  ANALYSIS_METRICS.forEach((m) => {
    const v = Number(metrics[m.key]);
    if (!isNaN(v) && v > 0) {
      const norm = m.key === 'agility'
        ? Math.max(0, Math.min(100, 100 - (v / m.max) * 100))
        : Math.max(0, Math.min(100, (v / m.max) * 100));
      sum += norm;
      count += 1;
    }
  });
  return count ? Math.round(sum / count) : 0;
}

/** آخرین وضعیت تحلیل هر بازیکن */
export function lastAnalysis(playerId) {
  return reports({ playerId, type: 'analysis' })[0] || null;
}

/** میانگین تحلیل تیم در هر آیتم */
export function teamMetricAverages() {
  const out = {};
  ANALYSIS_METRICS.forEach((m) => {
    const vals = state.reports
      .filter((r) => r.type === 'analysis' && r.metrics && !isNaN(Number(r.metrics[m.key])))
      .map((r) => Number(r.metrics[m.key]));
    out[m.key] = vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : 0;
  });
  return out;
}

/* ─────────── شهریه ─────────── */

/** ماه‌های بدهی بازیکن از زمان ثبت‌نام تا پایان ماه جاری */
export function monthsOf(playerId) {
  const p = getPlayer(playerId);
  if (!p) return [];
  const start = p.joinedMonth || J.monthKey(p.registerDate || J.todayStr());
  return J.monthsBetween(start, J.monthKey(J.todayStr()));
}

export function tuitionRecord(playerId, month) {
  const rec = (state.tuition[playerId] || {})[month];
  return rec || null;
}

export function setTuition(playerId, month, patch) {
  if (!state.tuition[playerId]) state.tuition[playerId] = {};
  const prev = state.tuition[playerId][month] || { status: 'unpaid' };
  state.tuition[playerId][month] = { ...prev, ...patch };
  save();
  recalcAccounts();
  return state.tuition[playerId][month];
}

export function tuitionStatus(playerId) {
  const p = getPlayer(playerId);
  const months = monthsOf(playerId);
  const current = J.monthKey(J.todayStr());
  const paid = [];
  const pending = [];
  const overdue = [];
  months.forEach((m) => {
    const rec = tuitionRecord(playerId, m);
    const st = rec ? rec.status : 'unpaid';
    if (st === 'paid') paid.push(m);
    else if (st === 'pending') { if (m === current) pending.push(m); else overdue.push(m); }
    else if (m === current) pending.push(m);
    else overdue.push(m);
  });
  let color = 'green';
  if (overdue.length >= 2) color = 'red';
  else if (pending.length || overdue.length) color = 'gold';
  if (!months.length) color = 'gray';
  return {
    months,
    paid,
    pending,
    overdue,
    color,
    deactivated: overdue.length >= 2,
    totalDebt: overdue.length * ((p && p.monthlyFee) || 0),
    lastPayment: paid.length ? state.tuition[playerId][paid[paid.length - 1]] : null,
  };
}

/** محاسبه و اعمال غیرفعال‌سازی خودکار حساب‌ها */
export function recalcAccounts(silent = false) {
  let changed = 0;
  state.players.forEach((p) => {
    const st = tuitionStatus(p.id);
    const shouldBeActive = st.overdue.length < 2;
    if (p.active !== shouldBeActive) {
      p.active = shouldBeActive;
      changed += 1;
      if (!silent) {
        logEvent('tuition', shouldBeActive
          ? `حساب ${p.name} پس از تسویه شهریه فعال شد`
          : `حساب ${p.name} به دلیل دو ماه عدم پرداخت شهریه غیرفعال شد`);
      }
    }
  });
  save();
  return changed;
}

export function approveTuition(playerId, month, amount) {
  const p = getPlayer(playerId);
  setTuition(playerId, month, {
    status: 'paid',
    amount: Number(amount) || (p ? p.monthlyFee : 0),
    approvedAt: new Date().toISOString(),
    approvedBy: 'manager',
  });
  sendMessage({
    playerId,
    audience: 'parent',
    kind: 'tuition',
    title: `تایید پرداخت شهریه ${J.monthLabel(month)}`,
    body: `پرداخت شهریه شما برای ماه ${J.monthLabel(month)} با مبلغ ${Number(amount || 0).toLocaleString('fa-IR')} ریال تایید شد. با تشکر از همکاری شما.`,
  });
  logEvent('tuition', `شهریه ${J.monthLabel(month)} برای ${p ? p.name : 'بازیکن'} تایید شد`);
}

export function submitReceipt(playerId, month, fileId, note) {
  setTuition(playerId, month, {
    status: 'pending',
    receiptFile: fileId,
    note: note || '',
    submittedAt: new Date().toISOString(),
  });
  const p = getPlayer(playerId);
  sendMessage({
    playerId,
    audience: 'player',
    kind: 'tuition',
    title: `ارسال رسید شهریه ${J.monthLabel(month)}`,
    body: `رسید واریز شهریه ${p ? p.name : ''} برای ماه ${J.monthLabel(month)} ارسال شد و در انتظار تایید مدیر باشگاه است.`,
  });
}

export function rejectTuition(playerId, month, reason) {
  setTuition(playerId, month, { status: 'unpaid', receiptFile: null, note: reason || '' });
  sendMessage({
    playerId,
    audience: 'player',
    kind: 'tuition',
    title: `رد رسید شهریه ${J.monthLabel(month)}`,
    body: reason || 'رسید ارسال‌شده مورد تایید قرار نگرفت. لطفا رسید صحیح را دوباره ارسال کنید.',
  });
}

export function pendingTuitionList() {
  const out = [];
  state.players.forEach((p) => {
    monthsOf(p.id).forEach((m) => {
      const rec = tuitionRecord(p.id, m);
      if (rec && rec.status === 'pending') out.push({ player: p, month: m, record: rec });
    });
  });
  return out.sort((a, b) => (a.record.submittedAt < b.record.submittedAt ? 1 : -1));
}

/* ─────────── برنامه سالانه ─────────── */

export function annualPlan(playerId, date) {
  const bucket = state.annualPlans[playerId] || {};
  return bucket[date] || null;
}

export function setAnnualPlan(playerId, date, data) {
  if (!state.annualPlans[playerId]) state.annualPlans[playerId] = {};
  const prev = state.annualPlans[playerId][date] || {};
  const item = {
    date,
    title: data.title || (prev.title || 'تمرین'),
    desc: data.desc || '',
    files: data.files || prev.files || [],
    visible: data.visible !== undefined ? data.visible : (prev.visible !== false),
    createdAt: new Date().toISOString(),
  };
  state.annualPlans[playerId][date] = item;
  const p = getPlayer(playerId);
  if (item.visible) {
    sendMessage({
      playerId,
      audience: 'player',
      kind: 'annual',
      title: `برنامه سالانه ${J.longDate(date)}`,
      body: `مربی برای شما در تقویم سالانه تمرین «${item.title}» را ثبت کرد.${item.desc ? ' توضیح: ' + item.desc : ''}`,
    });
  }
  logEvent('annual', `برنامه سالانه ${J.longDate(date)} برای ${p ? p.name : 'بازیکن'} ثبت شد`);
  save();
  return item;
}

export function toggleAnnualVisible(playerId, date) {
  const item = annualPlan(playerId, date);
  if (!item) return null;
  item.visible = !item.visible;
  save();
  return item;
}

export function removeAnnualPlan(playerId, date) {
  if (state.annualPlans[playerId]) {
    const item = state.annualPlans[playerId][date];
    if (item && item.files) item.files.forEach((f) => deleteFile(f));
    delete state.annualPlans[playerId][date];
    save();
  }
}

export function annualDays(playerId) {
  return Object.values(state.annualPlans[playerId] || {}).sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function annualSummary(playerId) {
  const days = annualDays(playerId);
  return {
    total: days.length,
    visible: days.filter((d) => d.visible).length,
    hidden: days.filter((d) => !d.visible).length,
    files: days.reduce((n, d) => n + (d.files ? d.files.length : 0), 0),
  };
}

export function annualStats() {
  let total = 0;
  let visible = 0;
  Object.keys(state.annualPlans).forEach((pid) => {
    annualDays(pid).forEach((d) => {
      total += 1;
      if (d.visible) visible += 1;
    });
  });
  return { total, visible, hidden: total - visible };
}

/* ─────────── پیام‌ها ─────────── */

export function sendMessage({ playerId, audience = 'player', title, body, kind = 'info' }) {
  const item = {
    id: uid('msg'),
    playerId,
    audience,
    kind,
    title,
    body,
    read: false,
    at: new Date().toISOString(),
    date: J.todayStr(),
    time: `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`,
  };
  state.messages.unshift(item);
  return item;
}

export function sendMany(ids, payload) {
  ids.forEach((id) => sendMessage({ ...payload, playerId: id }));
  save();
  logEvent('message', `${ids.length} پیام برای بازیکنان ارسال شد`);
}

export function messages(filter = {}) {
  return state.messages
    .filter((m) => {
      if (filter.playerId && m.playerId !== filter.playerId) return false;
      if (filter.audience && m.audience !== filter.audience) return false;
      return true;
    })
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}

export function markRead(ids) {
  state.messages.forEach((m) => { if (ids.includes(m.id)) m.read = true; });
  save();
}

export function unreadCount(playerId, audiences = ['player', 'parent']) {
  return state.messages.filter((m) => m.playerId === playerId && audiences.includes(m.audience) && !m.read).length;
}

export function messageStats() {
  return {
    total: state.messages.length,
    player: state.messages.filter((m) => m.audience === 'player').length,
    parent: state.messages.filter((m) => m.audience === 'parent').length,
    week: state.messages.filter((m) => J.diffDays(m.date, J.todayStr()) <= 7).length,
    unread: state.messages.filter((m) => !m.read).length,
  };
}

/* ─────────── آمار کلی ─────────── */

export function dashboardStats() {
  const list = players();
  const today = todayAttendanceStat();
  const tui = list.map((p) => ({ p, st: tuitionStatus(p.id) }));
  const red = tui.filter((x) => x.st.color === 'red');
  const gold = tui.filter((x) => x.st.color === 'gold');
  const green = tui.filter((x) => x.st.color === 'green');
  const sessions = attendanceSessions();
  const lastSessions = sessions.slice(0, 7).reverse().map((d) => {
    const rec = state.attendance[d] || {};
    const present = list.filter((p) => rec[p.id] === 'present').length;
    const absent = list.filter((p) => rec[p.id] === 'absent').length;
    return { date: d, present, absent, total: list.length };
  });
  const avgAttend = list.length
    ? Math.round(list.reduce((s, p) => s + attendanceSummary(p.id).percent, 0) / list.length)
    : 0;
  return {
    players: list.length,
    active: list.filter((p) => p.active !== false).length,
    deactivated: list.filter((p) => p.active === false).length,
    today,
    attendanceAvg: avgAttend,
    sessions: sessions.length,
    lastSessions,
    tuition: { red: red.length, gold: gold.length, green: green.length, redList: red.map((x) => x.p) },
    reports: state.reports.length,
    reportsToday: state.reports.filter((r) => r.date === J.todayStr()).length,
    plans: state.dailyPlans.length,
    activities: state.activities.length,
    activitiesToday: state.activities.filter((a) => a.date === J.todayStr()).length,
    messages: messageStats(),
    annual: annualStats(),
    pendingReceipts: pendingTuitionList().length,
  };
}

/** بازیکنان برتر بر اساس امتیاز تحلیل */
export function topPlayers(limit = 5) {
  return players()
    .map((p) => {
      const last = lastAnalysis(p.id);
      return { player: p, score: last ? overallScore(last.metrics) : 0, date: last ? last.date : null, att: attendanceSummary(p.id).percent };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/* ─────────── داده اولیه نمونه ─────────── */

function seed() {
  state.settings = {
    clubName: CLUB_INFO.name,
    managerUser: 'modir',
    managerPass: 'modir1234',
    monthlyFee: 2500000,
    sessionTime: '۱۷:۳۰',
    address: 'تهران، مجموعه ورزشی آرنا، زمین شماره ۲',
    coachName: 'کاپیتان رضا مرادی',
  };
  state.players = [];
  state.attendance = {};
  state.attendanceSessions = [];
  state.dailyPlans = [];
  state.activities = [];
  state.reports = [];
  state.tuition = {};
  state.annualPlans = {};
  state.messages = [];
  state.log = [];

  const dt = J.today();
  const cy = dt.jy;
  const cm = dt.jm;

  const roster = [
    ['آریا محمدی', 'حسن', '0012345671', 'هافبک', 4, '482913', 'green'],
    ['امیرحسین کریمی', 'مجید', '0012345672', 'مهاجم', 4, '731204', 'green'],
    ['سامان رضایی', 'علی', '0012345673', 'مدافع', 4, '105938', 'gold'],
    ['پویا نیک‌پور', 'رضا', '0012345674', 'دروازه‌بان', 4, '662471', 'green'],
    ['مهدی اسدی', 'کریم', '0012345675', 'هافبک', 3, '884520', 'red'],
    ['رضا شریفی', 'ناصر', '0012345676', 'مهاجم', 3, '319467', 'gold'],
    ['یاسین قادری', 'بهرام', '0012345677', 'مدافع', 3, '572830', 'green'],
    ['کیان مرادی', 'سعید', '0012345678', 'هافبک', 2, '206915', 'green'],
    ['بردیا صادقی', 'حمید', '0012345679', 'مهاجم', 2, '943182', 'green'],
    ['نوید طاهری', 'جلال', '0012345680', 'مدافع', 1, '618374', 'gold'],
  ];

  roster.forEach((r, i) => {
    const [name, fatherName, nid, position, monthsBack, pass] = r;
    let ym = cm - monthsBack + 1;
    let yy = cy;
    while (ym < 1) { ym += 12; yy -= 1; }
    const regDate = J.fmt(yy, ym, 5);
    state.players.push({
      id: 'p_seed_' + (i + 1),
      name,
      fatherName,
      nationalId: nid,
      birthDate: J.fmt(yy - 16, (i % 12) + 1, (i * 3) % 28 + 1),
      address: 'تهران، خیابان ' + ['ولیعصر', 'آزادی', 'انقلاب', 'شریعتی', 'دماوند'][i % 5] + '، پلاک ' + (i * 11 + 7),
      phone: '0912' + String(1000000 + i * 13457).slice(0, 7),
      insuranceDate: J.fmt(cy, Math.max(1, cm - 2), 12),
      position,
      registerDate: regDate,
      joinedMonth: J.monthKey(regDate),
      monthlyFee: 2500000,
      password: pass,
      active: true,
      createdAt: new Date().toISOString(),
    });
  });

  // حضور و غیاب ۹ جلسه گذشته
  const sessionDays = [];
  for (let back = 0; back < 21 && sessionDays.length < 9; back += 1) {
    const d = J.addDays(J.todayStr(), -back);
    const wd = J.weekDay(J.parse(d).jy, J.parse(d).jm, J.parse(d).jd);
    if (wd === 0 || wd === 2 || wd === 4) sessionDays.push(d);
  }
  sessionDays.reverse().forEach((d, si) => {
    state.attendance[d] = {};
    state.attendanceSessions.push(d);
    state.players.forEach((p, pi) => {
      const absent = (pi * 3 + si * 5) % 11 === 0;
      state.attendance[d][p.id] = absent ? 'absent' : 'present';
    });
  });

  // وضعیت شهریه بر اساس رنگ تعیین‌شده
  const colorOf = {};
  roster.forEach((r, i) => { colorOf[state.players[i].id] = r[6]; });
  const curKey = J.monthKeyOf(cy, cm);
  state.players.forEach((p) => {
    const months = J.monthsBetween(p.joinedMonth, curKey);
    state.tuition[p.id] = {};
    const color = colorOf[p.id];
    months.forEach((m, idx) => {
      const isLast = idx === months.length - 1;
      if (color === 'green') {
        state.tuition[p.id][m] = { status: 'paid', amount: p.monthlyFee, approvedAt: new Date().toISOString() };
      } else if (color === 'gold') {
        if (isLast) state.tuition[p.id][m] = { status: 'pending', receiptFile: null, submittedAt: new Date().toISOString() };
        else state.tuition[p.id][m] = { status: 'paid', amount: p.monthlyFee, approvedAt: new Date().toISOString() };
      } else {
        // سه ماه آخر بدون پرداخت: ماه جاری «در انتظار» و دو ماه قبل «معوق» → رنگ قرمز و غیرفعال‌سازی
        if (idx >= Math.max(0, months.length - 3)) state.tuition[p.id][m] = { status: 'unpaid' };
        else state.tuition[p.id][m] = { status: 'paid', amount: p.monthlyFee, approvedAt: new Date().toISOString() };
      }
    });
  });

  // برنامه روزانه، فعالیت و گزارش برای چند بازیکن
  const exerciseSets = [
    ['گرم‌کردن و کشش', '۱۵ دقیقه دویدن سبک + حرکات کششی'],
    ['تمرین پاس کوتاه', '۴ ست × ۲۰ پاس دو نفره'],
    ['شوت به دروازه', '۳۰ شوت از فاصله ۱۸ متر'],
    ['بازی در زمین کوچک', '۴ بازی ۵ نفره ۶ دقیقه‌ای'],
  ];

  const lastAnalyses = [];
  state.players.slice(0, 7).forEach((p, i) => {
    [-2, -5].forEach((back, bi) => {
      const d = J.addDays(J.todayStr(), back);
      state.dailyPlans.push({
        id: 'dp_seed_' + i + '_' + bi,
        playerId: p.id,
        date: d,
        title: bi === 0 ? 'تمرین سرعتی و پاس' : 'تمرین قدرتی و ریکاوری',
        desc: bi === 0
          ? 'روی سرعت واکنش و دقت پاس در فضای فشرده تمرکز کن. قبل از شروع حتماً گرم‌کردن کامل انجام بده.'
          : 'تمرین سبک برای بازسازی عضلات. حتماً آب کافی مصرف کن و خواب کافی داشته باش.',
        exercises: bi === 0 ? exerciseSets : exerciseSets.slice(0, 2),
        files: [],
        sent: true,
        createdAt: new Date().toISOString(),
      });
    });
    [-1, -3, -6].forEach((back) => {
      state.activities.push({
        id: uid('act'),
        playerId: p.id,
        date: J.addDays(J.todayStr(), back),
        type: ACTIVITY_TYPES[(i + Math.abs(back)) % ACTIVITY_TYPES.length],
        title: 'جلسه تمرینی معمول',
        desc: 'مسافت و شدت تمرین توسط مربی ثبت شد.',
        minutes: 75 + (i % 4) * 10,
        intensity: ACTIVITY_INTENSITY[(i + back + 4) % 4],
        calories: 480 + i * 22,
        score: 6 + (i % 4),
        files: [],
        createdAt: new Date().toISOString(),
      });
    });

    const metricFor = (boost) => ({
      speed: 26 + ((i * 1.3 + boost) % 8),
      distance: 6.2 + ((i * 0.4 + boost) % 2.4),
      sprint: 28 + ((i * 3 + boost * 2) % 18),
      passAcc: 68 + ((i * 3 + boost) % 24),
      shotAcc: 55 + ((i * 4 + boost) % 30),
      heart: 145 + (i % 6) * 4,
      vo2: 48 + ((i * 1.1 + boost) % 10),
      agility: 12.4 + ((i * 0.3) % 2.6),
    });

    [-3, -9].forEach((back, bi) => {
      const d = J.addDays(J.todayStr(), back);
      const rep = {
        id: 'rep_seed_' + i + '_' + bi,
        playerId: p.id,
        date: d,
        type: 'analysis',
        title: 'تحلیل عملکرد با دستگاه سنجش',
        text: '',
        rating: 0,
        metrics: metricFor(bi * 0.7),
        source: 'دستگاه تحلیل آرنا اسکن',
        files: [],
        sent: true,
        createdAt: new Date().toISOString(),
      };
      state.reports.push(rep);
      lastAnalyses.push(rep);
    });

    if (i % 2 === 0) {
      const d = J.addDays(J.todayStr(), -1);
      state.reports.push({
        id: 'repm_seed_' + i,
        playerId: p.id,
        date: d,
        type: 'manager',
        title: 'یادداشت مربی',
        text: ['تسلط خوب روی توپ و دقت پاس مطلوب بود، روی قدرت نبرد تن‌به‌تن کار کن.',
          'امروز تمرکز کامل داشت. سرعت تصمیم‌گیری بهتر از جلسه قبل بود.',
          'در فاز دفاعی بی‌نظم بودی، جایگیری در توپ‌های بلند را تمرین کن.'][i % 3],
        rating: 7 + (i % 3),
        metrics: null,
        source: '',
        files: [],
        sent: true,
        createdAt: new Date().toISOString(),
      });
    }
  });

  // برنامه سالانه نمونه
  state.players.slice(0, 5).forEach((p, i) => {
    [-7, 0, 3, 10].forEach((forward, fi) => {
      const d = J.addDays(J.todayStr(), forward);
      if (!state.annualPlans[p.id]) state.annualPlans[p.id] = {};
      state.annualPlans[p.id][d] = {
        date: d,
        title: ['تمرین تاکتیکی تیمی', 'بازی تدارکاتی دوستانه', 'تمرین بدنسازی', 'جلسه آنالیز ویدیویی'][fi],
        desc: 'طبق برنامه سالانه باشگاه — همراه داشتن کفش مناسب و بطری آب الزامی است.',
        files: [],
        visible: fi !== 3,
        createdAt: new Date().toISOString(),
      };
    });
  });

  // پیام‌های نمونه
  const somePlayers = state.players.slice(0, 6);
  somePlayers.forEach((p, i) => {
    sendMessage({
      playerId: p.id,
      audience: 'player',
      kind: 'plan',
      title: 'برنامه تمرینی امروز',
      body: 'برنامه تمرینی امروز در بخش «برنامه روزانه» قرار گرفت. لطفاً قبل از ساعت ۱۷ در زمین حاضر باش.',
    });
    if (i % 2 === 0) {
      sendMessage({
        playerId: p.id,
        audience: 'parent',
        kind: 'attendance',
        title: 'گزارش عدم حضور در تمرین',
        body: 'والد گرامی، فرزند شما در جلسه تمرین امروز حضور نداشت. لطفاً در صورت وجود مشکل با مربی هماهنگ کنید.',
      });
    }
    if (i % 3 === 0) {
      sendMessage({
        playerId: p.id,
        audience: 'parent',
        kind: 'tuition',
        title: 'یادآوری شهریه',
        body: 'والد گرامی، شهریه ماه گذشته هنوز پرداخت نشده است. پرداخت به‌موقع باعث جلوگیری از غیرفعال شدن حساب کاربری می‌شود.',
      });
    }
  });

  logEvent('system', 'داده اولیه باشگاه بارگذاری شد');
  save();
}
