/**
 * پنل مدیر باشگاه — ۹ بخش: خانه، حضور و غیاب، برنامه روزانه، ثبت فعالیت،
 * گزارش روزانه، شهریه، برنامه سالانه، پروفایل بازیکنان، ثبت‌نام
 */

import * as J from './jalali.js';
import * as S from './store.js';
import * as UI from './ui.js';
import { saveFile, deleteFile, getFilesMeta, getFileURL, kindOf, fileSize } from './db.js';

const {
  esc, icon, hydrateIcons, toast, openModal, confirmBox, promptBox, badge, avatarHTML, resizeImage,
  sectionHead, statCard, progressBar, emptyState, tableHTML, datePickerHTML, bindDatePickers,
  dpValue, playerOptions, optionList, readForm, formRow, textInput, textArea, selectInput,
  fileRowHTML, bindFileButtons, uploadBoxHTML, paintUploadList, radarChart, columnChart, donut,
  money, openFileById, previewFileById,
} = UI;

export const NAV = [
  { id: 'home', label: 'خانه', short: 'خانه', icon: 'home', sub: 'نمای کلی باشگاه و آمار زنده' },
  { id: 'attendance', label: 'حضور و غیاب', short: 'حضور', icon: 'check', sub: 'ثبت حاضرین و غایبین هر جلسه و اطلاع‌رسانی به والدین' },
  { id: 'daily', label: 'برنامه روزانه', short: 'روزانه', icon: 'calendar', sub: 'تمرین روزانه هر بازیکن همراه با فایل تمرین' },
  { id: 'activity', label: 'ثبت فعالیت روزانه', short: 'فعالیت', icon: 'dumbbell', sub: 'ثبت فعالیت بدنی و تمرین انجام‌شده بازیکنان' },
  { id: 'report', label: 'گزارش روزانه', short: 'گزارش', icon: 'clipboard', sub: 'یادداشت مربی و تحلیل نرم‌افزاری عملکرد' },
  { id: 'tuition', label: 'شهریه', short: 'شهریه', icon: 'wallet', sub: 'تایید رسید واریز و مدیریت پرداخت‌ها', badge: () => S.pendingTuitionList().length },
  { id: 'annual', label: 'برنامه سالانه', short: 'سالانه', icon: 'grid', sub: 'تقویم سالانه تمرین و مجوز مشاهده بازیکن' },
  { id: 'profiles', label: 'پروفایل بازیکنان', short: 'بازیکنان', icon: 'idcard', sub: 'مشخصات فردی، ویرایش و مدیریت حساب‌ها' },
  { id: 'register', label: 'ثبت نام بازیکن', short: 'ثبت‌نام', icon: 'plus', sub: 'افزودن بازیکن جدید به تمام لیست‌های باشگاه' },
];

export const MOBILE = ['home', 'attendance', 'report', 'tuition', 'profiles'];

/* ═══════════════ ابزارهای مشترک ═══════════════ */

function dotFor(player) {
  const st = S.tuitionStatus(player.id);
  const label = st.color === 'red' ? 'بدهی بیش از دو ماه' : st.color === 'gold' ? 'در انتظار تایید / بدهی جاری' : st.color === 'green' ? 'شهریه تسویه' : 'بدون سابقه';
  return `<span class="tui-status-dot dot-${st.color}" title="${esc(label)}"></span>`;
}

function playerGrid(list, opts = {}) {
  if (!list.length) return emptyState('users', 'بازیکنی یافت نشد', 'برای شروع، از بخش «ثبت نام بازیکن» بازیکن جدید اضافه کنید.');
  return `<div class="grid g-auto">${list.map((p) => {
    const att = S.attendanceSummary(p.id);
    const st = S.tuitionStatus(p.id);
    const plans = S.dailyPlans(p.id).length;
    return `<div class="p-card ${p.active === false ? 'off' : ''}" data-pick="${p.id}">
      <div class="p-top">
        ${avatarHTML(p.name, 46, '', p.photo)}
        <div style="min-width:0">
          <b>${esc(p.name)}</b>
          <small>${esc(p.position || 'بازیکن')} • ${J.toFa(p.nationalId)}</small>
        </div>
        <div style="margin-right:auto;display:grid;gap:6px;justify-items:end">
          ${dotFor(p)}
          ${p.active === false ? badge('غیرفعال', 'red', 'lock') : ''}
        </div>
      </div>
      <div class="p-meta">
        <div><b>${J.toFa(att.percent)}٪</b><span>حضور</span></div>
        <div><b>${J.toFa(plans)}</b><span>برنامه</span></div>
        <div><b>${J.toFa(st.overdue.length)}</b><span>ماه بدهی</span></div>
      </div>
      ${opts.showActions ? `<div class="row-actions" style="justify-content:space-between">
        <button class="btn btn-ghost btn-sm" data-open-profile="${p.id}">${icon('eye', 15)} پروفایل</button>
        <button class="btn btn-outline btn-sm" data-edit-player="${p.id}">${icon('edit', 15)} ویرایش</button>
      </div>` : ''}
    </div>`;
  }).join('')}</div>`;
}

/** فهرست بازیکنان به‌صورت لیست همراه عکس؛ با انتخاب هر ردیف پروفایل باز می‌شود */
function playerList(list) {
  if (!list.length) return emptyState('users', 'بازیکنی یافت نشد', 'برای شروع، از بخش «ثبت نام بازیکن» بازیکن جدید اضافه کنید.');
  return `<div class="p-list">${list.map((p) => {
    const att = S.attendanceSummary(p.id);
    const st = S.tuitionStatus(p.id);
    const plans = S.dailyPlans(p.id).length;
    const statusText = st.color === 'red' ? 'بدهی بیش از دو ماه' : st.color === 'gold' ? 'در انتظار تایید / بدهی جاری' : st.color === 'green' ? 'شهریه تسویه' : 'بدون سابقه';
    return `<div class="p-row ${p.active === false ? 'off' : ''}" data-pick="${p.id}">
      <span class="p-row-av">${avatarHTML(p.name, 52, '', p.photo)}${dotFor(p)}</span>
      <div class="p-row-main">
        <b>${esc(p.name)}</b>
        <small>${esc(p.position || 'بازیکن')} • کد ملی ${J.toFa(p.nationalId)}${p.fatherName ? ` • فرزند ${esc(p.fatherName)}` : ''}</small>
      </div>
      <div class="p-row-stats">
        <span class="p-pill"><b>${J.toFa(att.percent)}٪</b> حضور</span>
        <span class="p-pill"><b>${J.toFa(plans)}</b> برنامه</span>
        <span class="p-pill ${st.overdue.length ? 'bad' : ''}"><b>${J.toFa(st.overdue.length)}</b> ماه بدهی</span>
        ${p.active === false ? badge('غیرفعال', 'red', 'lock') : badge(statusText, st.color === 'red' ? 'red' : st.color === 'gold' ? 'gold' : st.color === 'green' ? 'emerald' : 'muted', 'shieldCheck')}
      </div>
      <div class="p-row-actions">
        <button class="btn btn-ghost btn-sm" data-open-profile="${p.id}">${icon('eye', 15)} پروفایل</button>
        <button class="btn btn-outline btn-sm" data-edit-player="${p.id}">${icon('edit', 15)} ویرایش</button>
      </div>
    </div>`;
  }).join('')}</div>`;
}

/** آماده‌سازی باکس بارگذاری فایل: بازگرداندن شناسه‌های انتخاب‌شده */
function setupUpload(scope, uploadId, onChange) {
  const box = scope.querySelector(`[data-upload="${uploadId}"]`);
  if (!box) return { ids: () => [], metas: () => [] };
  if (!box.__files) box.__files = [];

  const paint = () => {
    paintUploadList(scope, uploadId, box.__files, { removable: true });
    if (onChange) onChange(box.__files);
  };

  const add = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    for (const f of list) {
      const meta = await saveFile(f);
      box.__files.push(meta);
    }
    paint();
    toast(`${J.toFa(list.length)} فایل افزوده شد`, 'success');
  };

  box.onclick = async (e) => {
    const del = e.target.closest('[data-file-del]');
    if (del) {
      e.stopPropagation();
      const id = del.getAttribute('data-file-del');
      box.__files = box.__files.filter((m) => m.id !== id);
      await deleteFile(id);
      paint();
      return;
    }
    if (e.target.closest('.file-row')) return;
    const input = document.getElementById('hiddenFileInput');
    input.value = '';
    input.accept = box.getAttribute('data-accept') || '';
    input.multiple = box.getAttribute('data-multiple') === '1';
    input.onchange = () => add(input.files);
    input.click();
  };
  box.ondragover = (e) => { e.preventDefault(); box.classList.add('drag'); };
  box.ondragleave = () => box.classList.remove('drag');
  box.ondrop = (e) => { e.preventDefault(); box.classList.remove('drag'); add(e.dataTransfer.files); };
  bindFileButtons(box);

  return { ids: () => box.__files.map((m) => m.id), metas: () => box.__files };
}

function metricFormItems(metrics = {}) {
  return S.ANALYSIS_METRICS.map((m) => `<div class="field">
    <label>${esc(m.label)} <small style="color:var(--muted-2)">(${esc(m.unit)})</small></label>
    <div class="input-wrap plain"><input type="number" step="0.1" min="0" name="m_${m.key}" value="${metrics[m.key] !== undefined ? metrics[m.key] : ''}" placeholder="۰" /></div>
  </div>`).join('');
}

function readMetrics(scope) {
  const out = {};
  S.ANALYSIS_METRICS.forEach((m) => {
    const el = scope.querySelector(`[name="m_${m.key}"]`);
    const v = el && el.value !== '' ? Number(el.value) : null;
    if (v !== null && !isNaN(v)) out[m.key] = v;
  });
  return out;
}

function radarFromMetrics(metrics) {
  return radarChart(S.ANALYSIS_METRICS.map((m) => ({
    label: m.label,
    short: m.label.split(' ')[0],
    value: Number(metrics[m.key]) || 0,
    max: m.max,
  })));
}

function scoreRing(score) {
  const tone = score >= 75 ? '#00e29a' : score >= 50 ? '#ffc24b' : '#ff5a6e';
  return donut([
    { value: score, color: tone },
    { value: 100 - score, color: 'rgba(255,255,255,.08)' },
  ], { size: 120, thickness: 12, center: `<b>${J.toFa(score)}</b><span>از ۱۰۰</span>` });
}

/* ═══════════════ مسیریاب بخش‌ها ═══════════════ */

export async function render(id, host, ctx) {
  switch (id) {
    case 'home': return renderHome(host, ctx);
    case 'attendance': return renderAttendance(host, ctx);
    case 'daily': return renderDaily(host, ctx);
    case 'activity': return renderActivity(host, ctx);
    case 'report': return renderReport(host, ctx);
    case 'tuition': return renderTuition(host, ctx);
    case 'annual': return renderAnnual(host, ctx);
    case 'profiles': return renderProfiles(host, ctx);
    case 'register': return renderRegister(host, ctx);
    default: return renderHome(host, ctx);
  }
}

/* ═══════════════ ۱) خانه ═══════════════ */

async function renderHome(host, ctx) {
  const st = S.dashboardStats();
  const list = S.players();
  const avg = S.teamMetricAverages();
  const top = S.topPlayers(5);
  const events = S.events(7);

  host.innerHTML = `
    <section class="hero">
      <h2>سلام ${esc(S.settings().coachName || 'مربی')} 👋 <span class="grad-text">باشگاه آرنا</span></h2>
      <p>امروز ${esc(J.longDate(J.todayStr()))} — جلسه تمرین طبق روال ساعت ${J.toFa(S.settings().sessionTime)} در ${esc(S.settings().address)} برگزار می‌شود.
      وضعیت کلی تیم، حضور و غیاب، شهریه و گزارش‌های تحلیلی در این صفحه خلاصه شده است.</p>
      <div class="hero-badges">
        ${badge(`${J.toFa(st.players)} بازیکن`, 'sky', 'users')}
        ${badge(`${J.toFa(st.active)} حساب فعال`, 'emerald', 'shieldCheck')}
        ${st.deactivated ? badge(`${J.toFa(st.deactivated)} حساب غیرفعال`, 'red', 'lock') : badge('بدون حساب غیرفعال', 'muted', 'check')}
        ${st.today.marked ? badge(`حضور امروز ثبت شد (${J.toFa(st.today.present)} حاضر)`, 'emerald', 'check') : badge('حضور امروز ثبت نشده', 'gold', 'alert')}
      </div>
      <div class="hero-actions">
        <button class="btn btn-primary btn-xl" data-act="attendance">${icon('check', 19)} ثبت حضور و غیاب امروز</button>
        <button class="btn btn-ghost btn-xl" data-act="register">${icon('plus', 19)} ثبت‌نام بازیکن جدید</button>
        <button class="btn btn-ghost btn-xl" data-act="report">${icon('clipboard', 19)} ثبت گزارش روزانه</button>
        <button class="btn btn-ghost btn-xl" data-act="tuition">${icon('wallet', 19)} بررسی شهریه‌ها${st.pendingReceipts ? ` (${J.toFa(st.pendingReceipts)})` : ''}</button>
      </div>
    </section>

    <section class="grid g-4">
      ${statCard({ label: 'بازیکنان باشگاه', value: J.toFa(st.players), sub: `${J.toFa(st.active)} فعال • ${J.toFa(st.deactivated)} غیرفعال`, ico: 'users', tone: 'emerald' })}
      ${statCard({ label: 'حضور امروز', value: `${J.toFa(st.today.present)}/${J.toFa(st.today.total)}`, sub: st.today.marked ? `${J.toFa(st.today.absent)} غایب` : 'ثبت نشده', ico: 'check', tone: st.today.marked ? 'sky' : 'gold' })}
      ${statCard({ label: 'میانگین حضور تیم', value: `${J.toFa(st.attendanceAvg)}٪`, sub: `${J.toFa(st.sessions)} جلسه ثبت‌شده`, ico: 'chart', tone: 'violet' })}
      ${statCard({ label: 'شهریه', value: J.toFa(st.tuition.red), sub: `قرمز ${J.toFa(st.tuition.red)} • زرد ${J.toFa(st.tuition.gold)} • سبز ${J.toFa(st.tuition.green)}`, ico: 'wallet', tone: st.tuition.red ? 'red' : 'emerald' })}
    </section>

    ${st.tuition.redList.length || st.pendingReceipts ? `<div class="alert-box ${st.tuition.redList.length ? 'red' : ''}">
      ${icon(st.tuition.redList.length ? 'alert' : 'wallet', 20)}
      <div>
        ${st.tuition.redList.length ? `<b>${J.toFa(st.tuition.redList.length)} بازیکن با بدهی بیش از دو ماه:</b> ${esc(st.tuition.redList.map((p) => p.name).join('، '))} — حساب این بازیکنان به صورت خودکار غیرفعال شده است.` : ''}
        ${st.pendingReceipts ? `<div style="margin-top:4px"><b>${J.toFa(st.pendingReceipts)} رسید واریز</b> در انتظار تایید شماست.</div>` : ''}
      </div>
      <button class="btn btn-ghost btn-sm" style="margin-right:auto" data-act="tuition">مدیریت شهریه</button>
    </div>` : ''}

    <section class="split">
      <div class="stack">
        <div class="card">
          ${sectionHead('روند حضور در جلسات اخیر', 'درصد حاضرین در ۷ جلسه گذشته', `<button class="btn btn-ghost btn-sm" data-act="attendance">${icon('calendar', 15)} مدیریت حضور</button>`, 'chart')}
          <div style="margin-top:16px">
            ${st.lastSessions.length ? UI.columnChart(st.lastSessions.map((s) => ({
    label: J.longDate(s.date),
    short: J.toFa(J.parse(s.date).jd),
    value: s.total ? Math.round((s.present / s.total) * 100) : 0,
  })), { height: 190, suffix: '٪' }) : emptyState('calendar', 'جلسه‌ای ثبت نشده', 'پس از ثبت حضور و غیاب، روند حضور تیم اینجا نمایش داده می‌شود.')}
          </div>
        </div>

        <div class="card">
          ${sectionHead('تحلیل تیمی', 'میانگین آیتم‌های اندازه‌گیری‌شده توسط نرم‌افزار تحلیل', `<button class="btn btn-ghost btn-sm" data-act="report">${icon('clipboard', 15)} گزارش‌ها</button>`, 'target')}
          <div class="split" style="margin-top:12px">
            <div>${radarFromMetrics(avg)}</div>
            <div class="legend">
              ${S.ANALYSIS_METRICS.map((m) => `<div class="legend-row">${icon(m.icon, 15)}<span>${esc(m.label)}</span><b>${J.toFa(avg[m.key] || 0)} ${esc(m.unit === 'درصد' ? '٪' : '')}</b></div>`).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          ${sectionHead('بازیکنان برتر', 'بر اساس آخرین تحلیل نرم‌افزاری و درصد حضور', '', 'star')}
          <div style="margin-top:12px">
            ${tableHTML(['بازیکن', 'امتیاز تحلیل', 'حضور', 'تاریخ تحلیل'], top.map((t) => ({
    cells: [
      `<div class="cell-user">${avatarHTML(t.player.name, 36)}<div><b>${esc(t.player.name)}</b><small>${esc(t.player.position || '')}</small></div></div>`,
      `<b class="grad-text" style="font-size:16px">${J.toFa(t.score)}</b> <small style="color:var(--muted-2)">از ۱۰۰</small>`,
      `<div style="min-width:110px">${progressBar(t.att, t.att >= 70 ? 'emerald' : 'gold')}</div>`,
      t.date ? J.toFa(t.date) : '—',
    ],
  })), { empty: emptyState('star', 'تحلیلی ثبت نشده', 'پس از ثبت گزارش تحلیلی، رتبه‌بندی بازیکنان نمایش داده می‌شود.') })}
          </div>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          ${sectionHead('وضعیت شهریه', 'نسبت پرداخت‌ها در ماه جاری', '', 'wallet')}
          <div style="display:grid;place-items:center;margin:14px 0">
            ${donut([
    { value: st.tuition.green, color: '#00e29a' },
    { value: st.tuition.gold, color: '#ffc24b' },
    { value: st.tuition.red, color: '#ff5a6e' },
  ], { size: 156, thickness: 18, center: `<b>${J.toFa(st.players)}</b><span>بازیکن</span>` })}
          </div>
          <div class="legend">
            <div class="legend-row"><i style="background:#00e29a"></i> تسویه شده <b>${J.toFa(st.tuition.green)}</b></div>
            <div class="legend-row"><i style="background:#ffc24b"></i> در انتظار تایید <b>${J.toFa(st.tuition.gold)}</b></div>
            <div class="legend-row"><i style="background:#ff5a6e"></i> بدهی بیش از دو ماه <b>${J.toFa(st.tuition.red)}</b></div>
          </div>
        </div>

        <div class="card">
          ${sectionHead('آمار سریع', 'شاخص‌های کلیدی این هفته', '', 'sparkles')}
          <div class="stack" style="margin-top:12px">
            <div class="mini-line">${icon('clipboard', 16)} گزارش‌های ثبت‌شده امروز <b style="margin-right:auto">${J.toFa(st.reportsToday)}</b></div>
            <div class="mini-line">${icon('dumbbell', 16)} فعالیت‌های ثبت‌شده امروز <b style="margin-right:auto">${J.toFa(st.activitiesToday)}</b></div>
            <div class="mini-line">${icon('calendar', 16)} برنامه‌های روزانه فعال <b style="margin-right:auto">${J.toFa(st.plans)}</b></div>
            <div class="mini-line">${icon('grid', 16)} روزهای برنامه سالانه <b style="margin-right:auto">${J.toFa(st.annual.total)}</b></div>
            <div class="mini-line">${icon('send', 16)} پیام‌های هفته <b style="margin-right:auto">${J.toFa(st.messages.week)}</b></div>
          </div>
        </div>

        <div class="card">
          ${sectionHead('آخرین رویدادها', 'فعالیت‌های اخیر باشگاه', '', 'clock')}
          <div class="timeline" style="margin-top:12px">
            ${events.length ? events.map((e) => `<div class="tl-item">
              <b>${esc(e.text)}</b>
              <small>${J.toFa(e.date)} • ${J.toFa(e.at.slice(11, 16))}</small>
            </div>`).join('') : '<p style="color:var(--muted)">رویدادی ثبت نشده است.</p>'}
          </div>
        </div>

        <div class="card">
          ${sectionHead('تنظیمات باشگاه', 'اطلاعات پایه و رمز مدیر', '', 'shield')}
          <div class="form-grid cols-2" style="margin-top:12px">
            ${formRow('نام باشگاه', textInput('clubName', S.settings().clubName))}
            ${formRow('نام مربی / مدیر', textInput('coachName', S.settings().coachName))}
            ${formRow('مبلغ ماهانه شهریه (ریال)', textInput('monthlyFee', S.settings().monthlyFee, { type: 'number' }))}
            ${formRow('ساعت جلسه تمرین', textInput('sessionTime', S.settings().sessionTime))}
            <div class="field span-2">
              <label>محل تمرین</label>
              ${textInput('address', S.settings().address)}
            </div>
          </div>
          <div class="sec-r" style="margin-top:14px">
            <button class="btn btn-primary" data-save-settings>${icon('check', 17)} ذخیره تنظیمات</button>
            <button class="btn btn-ghost" data-change-pass>${icon('key', 17)} تغییر رمز مدیر</button>
            <button class="btn btn-ghost" data-reset-demo>${icon('refresh', 17)} بازنشانی داده نمونه</button>
          </div>
        </div>
      </div>
    </section>`;

  host.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => ctx.go(b.getAttribute('data-act')); });

  host.querySelector('[data-save-settings]').onclick = () => {
    const d = readForm(host);
    S.updateSettings({
      clubName: d.clubName,
      coachName: d.coachName,
      monthlyFee: Number(d.monthlyFee) || 0,
      sessionTime: d.sessionTime,
      address: d.address,
    });
    toast('تنظیمات باشگاه ذخیره شد');
    ctx.refresh();
  };

  host.querySelector('[data-change-pass]').onclick = async () => {
    const p1 = await promptBox({ title: 'تغییر رمز مدیر', label: 'رمز عبور جدید', type: 'password', okText: 'ثبت رمز' });
    if (!p1) return;
    if (p1.length < 6) return toast('رمز باید حداقل ۶ کاراکتر باشد', 'error');
    S.changeManagerPassword(p1);
    toast('رمز عبور مدیر با موفقیت تغییر کرد');
  };

  host.querySelector('[data-reset-demo]').onclick = async () => {
    const ok = await confirmBox({
      title: 'بازنشانی داده‌های نمونه',
      text: 'تمام بازیکنان، حضور و غیاب، گزارش‌ها و شهریه‌های ثبت‌شده پاک و داده نمونه اولیه بازگردانی می‌شود. این کار قابل بازگشت نیست.',
      okText: 'بازنشانی کن',
      danger: true,
    });
    if (!ok) return;
    S.resetAll();
    toast('داده‌های باشگاه بازنشانی شد', 'success');
    ctx.refresh();
    ctx.repaint();
  };
}

/* ═══════════════ ۲) حضور و غیاب ═══════════════ */

async function renderAttendance(host, ctx) {
  let date = J.todayStr();

  host.innerHTML = `
    <div class="card">
      ${sectionHead('جلسه تمرین', 'تاریخ جلسه را انتخاب کنید و وضعیت هر بازیکن را علامت بزنید', `
        <div style="min-width:190px" id="attDateWrap"></div>
        <button class="btn btn-ghost btn-sm" data-all-present>${icon('check', 15)} همه حاضر</button>
        <button class="btn btn-ghost btn-sm" data-clear>${icon('refresh', 15)} پاک کردن جلسه</button>`, 'check')}
      <div id="attSummary" style="margin-top:16px"></div>
    </div>
    <section class="split">
      <div class="card" id="attList"></div>
      <div class="stack" id="attSide"></div>
    </section>`;

  const dateWrap = host.querySelector('#attDateWrap');
  dateWrap.innerHTML = datePickerHTML('attDate', date);
  bindDatePickers(dateWrap);
  dateWrap.querySelector('[name="attDate"]').onchange = (e) => {
    if (!e.target.value) return;
    date = e.target.value;
    paint();
  };

  host.querySelector('[data-all-present]').onclick = () => {
    S.attendAll(date, S.players());
    toast(`همه بازیکنان برای ${J.longDate(date)} حاضر ثبت شدند`);
    paint();
  };

  host.querySelector('[data-clear]').onclick = async () => {
    const ok = await confirmBox({ title: 'پاک کردن جلسه', text: `تمام وضعیت‌های ثبت‌شده برای ${J.longDate(date)} حذف می‌شود.`, okText: 'پاک کن', danger: true, ico: 'refresh' });
    if (!ok) return;
    S.clearAttendance(date);
    toast('اطلاعات جلسه پاک شد', 'info');
    paint();
  };

  function paint() {
    const list = S.players();
    const rec = S.attendanceFor(date);
    const present = list.filter((p) => rec[p.id] === 'present');
    const absent = list.filter((p) => rec[p.id] === 'absent');
    const unmarked = list.filter((p) => !rec[p.id]);

    host.querySelector('#attSummary').innerHTML = `
      <div class="kpi-row">
        ${badge(`${J.toFa(present.length)} حاضر`, 'emerald', 'check')}
        ${badge(`${J.toFa(absent.length)} غایب`, 'red', 'close')}
        ${badge(`${J.toFa(unmarked.length)} ثبت‌نشده`, 'muted', 'clock')}
        <div style="flex:1;min-width:200px">${progressBar(list.length ? (present.length / list.length) * 100 : 0, 'emerald', 'درصد حضور این جلسه')}</div>
        <button class="btn btn-primary" data-send-parents ${absent.length ? '' : 'disabled'}>${icon('send', 17)} ارسال اسامی غایبین به والدین</button>
      </div>`;

    host.querySelector('#attList').innerHTML = `
      ${sectionHead('فهرست بازیکنان', `${J.longDate(date)} — ثبت خودکار با هر کلیک`, `<span class="tag tag-emerald">${icon('check', 13)} ذخیره خودکار</span>`, 'users')}
      <div class="att-list" style="margin-top:14px">
        ${list.length ? list.map((p) => {
    const st = rec[p.id];
    const att = S.attendanceSummary(p.id);
    return `<div class="att-row ${st ? 'is-' + st : ''}">
            ${avatarHTML(p.name, 40)}
            <div class="att-name">
              <b>${esc(p.name)}</b>
              <small>${esc(p.position || '')} • حضور کل: ${J.toFa(att.percent)}٪ ${p.active === false ? '• حساب غیرفعال' : ''}</small>
            </div>
            <div class="att-toggle">
              <button class="att-btn ${st === 'present' ? 'on-present' : ''}" data-mark="${p.id}" data-status="present">${icon('check', 15)} حاضر</button>
              <button class="att-btn ${st === 'absent' ? 'on-absent' : ''}" data-mark="${p.id}" data-status="absent">${icon('close', 15)} غایب</button>
            </div>
          </div>`;
  }).join('') : emptyState('users', 'بازیکنی ثبت نشده', 'ابتدا از بخش ثبت‌نام، بازیکن اضافه کنید.')}
      </div>`;

    host.querySelector('#attSide').innerHTML = `
      <div class="card">
        ${sectionHead('کارنامه حضور', 'درصد حضور در تمام جلسات ثبت‌شده', '', 'chart')}
        <div style="margin-top:12px">
          ${tableHTML(['بازیکن', 'حاضر', 'غایب', 'درصد حضور'], S.players().map((p) => {
    const a = S.attendanceSummary(p.id);
    return {
      cells: [
        `<div class="cell-user">${avatarHTML(p.name, 32)}<b>${esc(p.name)}</b></div>`,
        J.toFa(a.present),
        J.toFa(a.absent),
        `<div style="min-width:120px">${progressBar(a.percent, a.percent >= 70 ? 'emerald' : a.percent >= 40 ? 'gold' : 'red')}</div>`,
      ],
    };
  }), { compact: true, empty: emptyState('chart', 'داده‌ای وجود ندارد', 'پس از ثبت اولین جلسه، کارنامه نمایش داده می‌شود.') })}
        </div>
      </div>

      <div class="card">
        ${sectionHead('تاریخچه جلسات', 'برای مشاهده یا ویرایش، روی جلسه کلیک کنید', '', 'clock')}
        <div class="stack" style="margin-top:12px">
          ${S.attendanceSessions().slice(0, 8).map((d) => {
    const r = S.state.attendance[d] || {};
    const cnt = { present: 0, absent: 0 };
    Object.values(r).forEach((v) => { if (cnt[v] !== undefined) cnt[v] += 1; });
    return `<button class="att-row" data-session="${d}" style="text-align:right;cursor:pointer">
              <span class="sec-ic" style="width:36px;height:36px;border-radius:11px">${icon('calendar', 16)}</span>
              <div class="att-name"><b>${esc(J.longDate(d))}</b><small>${J.toFa(cnt.present)} حاضر • ${J.toFa(cnt.absent)} غایب</small></div>
              ${d === date ? badge('در حال مشاهده', 'sky') : ''}
            </button>`;
  }).join('') || '<p style="color:var(--muted)">جلسه‌ای ثبت نشده است.</p>'}
        </div>
      </div>

      <div class="alert-box">
        ${icon('info', 18)}
        <div>با ثبت غایبین، می‌توانید اسامی آن‌ها را به صورت پیام برای والدین ارسال کنید. این پیام‌ها در پنل بازیکن و در بخش پیام‌های والدین قابل مشاهده است.</div>
      </div>`;

    host.querySelectorAll('[data-mark]').forEach((b) => {
      b.onclick = () => {
        const pid = b.getAttribute('data-mark');
        const status = b.getAttribute('data-status');
        const cur = (S.state.attendance[date] || {})[pid];
        S.setAttendance(date, pid, cur === status ? null : status);
        paint();
      };
    });

    host.querySelectorAll('[data-session]').forEach((b) => {
      b.onclick = () => {
        date = b.getAttribute('data-session');
        dateWrap.innerHTML = datePickerHTML('attDate', date);
        bindDatePickers(dateWrap);
        dateWrap.querySelector('[name="attDate"]').onchange = (e) => { if (e.target.value) { date = e.target.value; paint(); } };
        paint();
      };
    });

    const sendBtn = host.querySelector('[data-send-parents]');
    sendBtn.onclick = async () => {
      const missing = S.absentees(date);
      if (!missing.length) return toast('غایبی برای ارسال وجود ندارد', 'warn');
      const ok = await confirmBox({
        title: 'ارسال اسامی غایبین به والدین',
        text: `برای والدین ${J.toFa(missing.length)} بازیکن غایب (${missing.map((p) => p.name).join('، ')}) پیام اطلاع‌رسانی ارسال شود؟`,
        okText: 'ارسال کن',
        ico: 'send',
      });
      if (!ok) return;
      S.sendMany(missing.map((p) => p.id), {
        audience: 'parent',
        kind: 'attendance',
        title: `عدم حضور در تمرین ${J.longDate(date)}`,
        body: `والد گرامی، فرزند شما در جلسه تمرین ${J.longDate(date)} حضور نداشت. لطفاً در صورت وجود مشکل یا بیماری، مربی را مطلع کنید.`,
      });
      toast(`پیام غیبت برای والدین ${J.toFa(missing.length)} بازیکن ارسال شد`, 'success', 'اطلاع‌رسانی انجام شد');
      ctx.repaint();
    };

    hydrateIcons(host);
  }

  paint();
}

/* ═══════════════ ۳) برنامه روزانه ═══════════════ */

async function renderDaily(host, ctx) {
  let sel = null;

  const list = () => S.players();
  paint();

  function paint() {
    if (!sel) {
      host.innerHTML = `
        <div class="card">
          ${sectionHead('برنامه تمرینی بازیکنان', 'برای ثبت یا مشاهده برنامه روزانه، روی بازیکن کلیک کنید',
    `<div class="input-wrap plain" style="min-width:230px">${icon('search', 16)}<input type="text" id="dpSearch" placeholder="جستجوی نام بازیکن..." /></div>`, 'calendar')}
        </div>
        <div id="dpGrid">${playerGrid(list())}</div>`;
      const search = host.querySelector('#dpSearch');
      search.oninput = () => {
        const q = search.value.trim();
        const found = list().filter((p) => p.name.includes(q) || p.nationalId.includes(J.toEn(q)));
        host.querySelector('#dpGrid').innerHTML = playerGrid(found);
        bindPicks();
        hydrateIcons(host);
      };
      bindPicks();
      return;
    }

    const p = S.getPlayer(sel);
    if (!p) { sel = null; return paint(); }
    const plans = S.dailyPlans(p.id);
    const att = S.attendanceSummary(p.id);

    host.innerHTML = `
      <div class="card">
        <div class="sec-head">
          <div class="sec-t">
            <button class="icon-btn" data-back>${icon('chevronRight', 18)}</button>
            ${avatarHTML(p.name, 52)}
            <div>
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.position || 'بازیکن')} • ${J.toFa(p.nationalId)} • حضور ${J.toFa(att.percent)}٪</p>
            </div>
          </div>
          <div class="sec-r">
            ${dotFor(p)}
            <button class="btn btn-ghost btn-sm" data-open-profile="${p.id}">${icon('eye', 15)} پروفایل</button>
            <button class="btn btn-primary btn-sm" data-add-plan>${icon('plus', 16)} ثبت برنامه جدید</button>
          </div>
        </div>
      </div>

      <div class="stack">
        ${plans.length ? plans.map((pl) => `<div class="card">
          <div class="sec-head">
            <div class="sec-t">
              <span class="sec-ic">${icon('calendar', 18)}</span>
              <div>
                <h3>${esc(pl.title)}</h3>
                <p>${esc(J.longDate(pl.date))}</p>
              </div>
            </div>
            <div class="sec-r">
              ${pl.sent ? badge('ارسال شده به بازیکن', 'emerald', 'send') : badge('ارسال نشده', 'gold', 'alert')}
              <button class="btn btn-ghost btn-sm" data-resend="${pl.id}">${icon('send', 15)} ارسال مجدد</button>
              <button class="icon-btn sm danger" data-del-plan="${pl.id}">${icon('trash', 16)}</button>
            </div>
          </div>
          ${pl.desc ? `<p style="color:#c6d2e8;margin-top:12px;font-size:13.2px">${esc(pl.desc)}</p>` : ''}
          <div class="split" style="margin-top:14px">
            <div>
              <h4 style="font-size:13px;color:var(--muted);margin-bottom:9px">${icon('dumbbell', 15)} سرفصل تمرین‌ها</h4>
              ${pl.exercises.length ? `<div class="stack gap-sm">${pl.exercises.map((e, i) => `<div class="mini-line"><span class="tag tag-sky">${J.toFa(i + 1)}</span>${esc(e)}</div>`).join('')}</div>` : '<p style="color:var(--muted-2);font-size:12.6px">سرفصلی ثبت نشده است.</p>'}
            </div>
            <div>
              <h4 style="font-size:13px;color:var(--muted);margin-bottom:9px">${icon('file', 15)} فایل‌های تمرین (ورد / پاورپوینت / ویدیو)</h4>
              <div class="stack gap-sm" data-files></div>
            </div>
          </div>
        </div>`).join('') : `<div class="card">${emptyState('calendar', 'برنامه‌ای ثبت نشده', 'برای این بازیکن هنوز برنامه تمرینی روزانه ثبت نشده است.', `<button class="btn btn-primary" data-add-plan>${icon('plus', 16)} ثبت اولین برنامه</button>`)}</div>`}
      </div>`;

    // بارگذاری اطلاعات فایل‌ها
    host.querySelectorAll('[data-files]').forEach(async (box, idx) => {
      const pl = plans[idx];
      const metas = await getFilesMeta(pl.files);
      box.innerHTML = metas.length ? metas.map((m) => fileRowHTML(m)).join('') : '<p style="color:var(--muted-2);font-size:12.6px">فایلی پیوست نشده است.</p>';
      bindFileButtons(box);
      hydrateIcons(box);
    });

    host.querySelector('[data-back]').onclick = () => { sel = null; paint(); };
    host.querySelectorAll('[data-add-plan]').forEach((b) => { b.onclick = () => openPlanModal(p, paint); });
    host.querySelectorAll('[data-open-profile]').forEach((b) => { b.onclick = () => openProfileModal(S.getPlayer(b.getAttribute('data-open-profile')), ctx); });
    host.querySelectorAll('[data-del-plan]').forEach((b) => {
      b.onclick = async () => {
        const ok = await confirmBox({ title: 'حذف برنامه روزانه', text: 'این برنامه و فایل‌های پیوست آن حذف می‌شود.', okText: 'حذف کن', danger: true });
        if (!ok) return;
        S.removeDailyPlan(b.getAttribute('data-del-plan'));
        toast('برنامه حذف شد', 'info');
        paint();
      };
    });
    host.querySelectorAll('[data-resend]').forEach((b) => {
      b.onclick = () => {
        const pl = S.dailyPlans(p.id).find((x) => x.id === b.getAttribute('data-resend'));
        if (!pl) return;
        S.sendMessage({
          playerId: p.id,
          audience: 'player',
          kind: 'plan',
          title: `یادآوری برنامه تمرینی ${J.longDate(pl.date)}`,
          body: `برنامه «${pl.title}» مجدداً برای شما ارسال شد. لطفاً فایل‌های تمرین را مطالعه کنید.`,
        });
        S.save();
        toast('برنامه مجدداً ارسال شد');
        ctx.repaint();
      };
    });
  }

  function bindPicks() {
    host.querySelectorAll('[data-pick]').forEach((c) => {
      c.onclick = () => { sel = c.getAttribute('data-pick'); paint(); };
    });
  }
}

function openPlanModal(player, done) {
  const body = `
    <div class="form-grid cols-2">
      ${formRow('تاریخ تمرین', datePickerHTML('date', J.todayStr()))}
      ${formRow('عنوان تمرین', textInput('title', '', { placeholder: 'مثال: تمرین سرعتی و دقت پاس' }))}
      <div class="field span-2">
        <label>توضیحات مربی</label>
        ${textArea('desc', '', { placeholder: 'توضیح کامل تمرین، نکات فنی و انتظارات مربی...', rows: 3 })}
      </div>
      <div class="field span-2">
        <label>سرفصل تمرین‌ها (هر خط یک تمرین)</label>
        ${textArea('exercises', '', { placeholder: 'گرم‌کردن و کشش ۱۵ دقیقه\n۴ ست پاس کوتاه\n۳۰ شوت به دروازه', rows: 4 })}
      </div>
      <div class="field span-2">
        <label>فایل‌های تمرین (word / pptx / mkv / pdf / تصویر)</label>
        ${uploadBoxHTML('plan_files', { title: 'افزودن فایل تمرین', accept: '.doc,.docx,.ppt,.pptx,.pdf,.mkv,.mp4,.mov,.png,.jpg,.jpeg,.webp' })}
      </div>
      <label class="remember span-2"><input type="checkbox" name="sent" checked /> <span>ارسال برنامه به بازیکن (اطلاع‌رسانی در پنل بازیکن)</span></label>
    </div>`;

  const m = openModal({
    title: 'ثبت برنامه روزانه',
    subtitle: `بازیکن: ${player.name}`,
    wide: true,
    body,
    footer: `<button class="btn btn-ghost" data-close>انصراف</button><button class="btn btn-primary" data-save>${icon('send', 17)} ثبت و ارسال</button>`,
    onMount(api) {
      bindDatePickers(api.root);
      const up = setupUpload(api.root, 'plan_files');
      api.root.querySelector('[data-save]').onclick = () => {
        const d = readForm(api.root);
        if (!d.title) return toast('عنوان تمرین را وارد کنید', 'error');
        if (!J.valid(d.date)) return toast('تاریخ تمرین نامعتبر است', 'error');
        S.addDailyPlan(player.id, {
          date: d.date,
          title: d.title,
          desc: d.desc,
          exercises: (d.exercises || '').split('\n').map((x) => x.trim()).filter(Boolean),
          files: up.ids(),
          sent: d.sent !== false,
        });
        toast('برنامه روزانه ثبت و برای بازیکن ارسال شد', 'success');
        m.close();
        done();
      };
    },
  });
}

/* ═══════════════ ۴) ثبت فعالیت روزانه ═══════════════ */

async function renderActivity(host, ctx) {
  let filterPlayer = '';
  let from = '';
  let to = '';

  host.innerHTML = `
    <section class="grid g-4" id="actStats"></section>
    <section class="split">
      <div class="card">
        ${sectionHead('ثبت فعالیت روزانه بازیکن', 'تمرین انجام‌شده، مدت، شدت و توضیحات را ثبت کنید', '', 'dumbbell')}
        <div class="form-grid cols-2" style="margin-top:14px">
          ${formRow('بازیکن', selectInput('playerId', playerOptions(S.players(), '')))}
          ${formRow('تاریخ فعالیت', datePickerHTML('date', J.todayStr()))}
          ${formRow('نوع فعالیت', selectInput('type', optionList(S.ACTIVITY_TYPES)))}
          ${formRow('عنوان فعالیت', textInput('title', '', { placeholder: 'مثال: تمرین پاس و شوت' }))}
          ${formRow('مدت (دقیقه)', textInput('minutes', '', { type: 'number', placeholder: '۹۰' }))}
          ${formRow('شدت تمرین', selectInput('intensity', optionList(S.ACTIVITY_INTENSITY, 'متوسط')))}
          ${formRow('کالری مصرفی (اختیاری)', textInput('calories', '', { type: 'number', placeholder: '۵۰۰' }))}
          ${formRow('ارزیابی کیفی مربی (۱ تا ۱۰)', selectInput('score', optionList(Array.from({ length: 10 }, (_, i) => i + 1), 7)))}
          <div class="field span-2">
            <label>شرح و نکات</label>
            ${textArea('desc', '', { placeholder: 'جزئیات فعالیت، نقاط قوت و ضعف بازیکن...', rows: 3 })}
          </div>
          <div class="field span-2">
            <label>فایل پیوست (اختیاری)</label>
            ${uploadBoxHTML('act_files', { title: 'افزودن فایل فعالیت', accept: '.pdf,.doc,.docx,.jpg,.png,.mp4,.mkv' })}
          </div>
        </div>
        <div class="sec-r" style="margin-top:14px">
          <button class="btn btn-primary" data-save-act>${icon('check', 17)} ثبت فعالیت</button>
          <button class="btn btn-ghost" data-reset-act>${icon('refresh', 16)} پاک کردن فرم</button>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          ${sectionHead('فیلتر گزارش', 'جستجو در فعالیت‌های ثبت‌شده', '', 'filter')}
          <div class="form-grid" style="margin-top:12px">
            ${formRow('بازیکن', selectInput('fPlayer', playerOptions(S.players(), '', { withAll: true })))}
            ${formRow('از تاریخ', datePickerHTML('fFrom', ''))}
            ${formRow('تا تاریخ', datePickerHTML('fTo', ''))}
          </div>
          <button class="btn btn-ghost btn-block" style="margin-top:12px" data-apply-filter>${icon('filter', 16)} اعمال فیلتر</button>
        </div>
        <div class="card">
          ${sectionHead('آخرین فعالیت‌ها', 'جدیدترین ثبت‌ها', '', 'clock')}
          <div class="timeline" style="margin-top:12px" id="actRecent"></div>
        </div>
      </div>
    </section>

    <section class="card" id="actTable"></section>`;

  const up = setupUpload(host, 'act_files');
  bindDatePickers(host);

  const paintStats = () => {
    const all = S.activities();
    const today = all.filter((a) => a.date === J.todayStr());
    const week = all.filter((a) => J.diffDays(a.date, J.todayStr()) <= 7);
    const sum = (arr) => arr.reduce((s, a) => s + (a.minutes || 0), 0);
    host.querySelector('#actStats').innerHTML = [
      statCard({ label: 'فعالیت‌های امروز', value: J.toFa(today.length), sub: `${J.toFa(sum(today))} دقیقه تمرین`, ico: 'dumbbell', tone: 'emerald' }),
      statCard({ label: 'دقایق تمرین هفته', value: J.toFa(sum(week)), sub: `${J.toFa(week.length)} فعالیت ثبت‌شده`, ico: 'clock', tone: 'sky' }),
      statCard({ label: 'میانگین شدت هفته', value: week.length ? J.toFa(Math.round(week.length ? week.reduce((s, a) => s + (a.score || 0), 0) / week.length : 0)) : '۰', sub: 'از ۱۰ نمره کیفی', ico: 'star', tone: 'gold' }),
      statCard({ label: 'کل فعالیت‌های ثبت‌شده', value: J.toFa(all.length), sub: `${J.toFa(sum(all))} دقیقه`, ico: 'clipboard', tone: 'violet' }),
    ].join('');
  };

  const paintTable = () => {
    const rows = S.activities().filter((a) => (!filterPlayer || a.playerId === filterPlayer)
      && (!from || J.diffDays(from, a.date) >= 0)
      && (!to || J.diffDays(a.date, to) >= 0));

    host.querySelector('#actTable').innerHTML = `
      ${sectionHead('فهرست فعالیت‌های ثبت‌شده', `${J.toFa(rows.length)} مورد`, '', 'list')}
      <div style="margin-top:14px">
        ${tableHTML(['بازیکن', 'تاریخ', 'نوع فعالیت', 'مدت', 'شدت', 'کالری', 'نمره', 'عملیات'], rows.map((a) => {
      const p = S.getPlayer(a.playerId);
      return {
        cells: [
          `<div class="cell-user">${avatarHTML(p ? p.name : '—', 32)}<b>${esc(p ? p.name : 'حذف‌شده')}</b></div>`,
          J.toFa(a.date),
          `<div><b>${esc(a.title || a.type)}</b><br><small style="color:var(--muted-2)">${esc(a.type)}</small></div>`,
          `${J.toFa(a.minutes)} دقیقه`,
          badge(a.intensity, a.intensity === 'بسیار سنگین' ? 'red' : a.intensity === 'سنگین' ? 'gold' : a.intensity === 'متوسط' ? 'sky' : 'emerald'),
          J.toFa(a.calories || 0),
          badge(`${J.toFa(a.score || 0)}/۱۰`, 'violet', 'star'),
          `<div class="row-actions"><button class="icon-btn sm" data-act-peek="${a.id}" title="جزئیات">${icon('eye', 15)}</button><button class="icon-btn sm danger" data-act-del="${a.id}" title="حذف">${icon('trash', 15)}</button></div>`,
        ],
      };
    }), { empty: emptyState('dumbbell', 'فعالیتی ثبت نشده', 'اولین فعالیت روزانه بازیکن را از فرم کنار ثبت کنید.') })}
      </div>`;

    host.querySelectorAll('[data-act-del]').forEach((b) => {
      b.onclick = async () => {
        const ok = await confirmBox({ title: 'حذف فعالیت', text: 'این فعالیت از سوابق بازیکن حذف می‌شود.', okText: 'حذف کن', danger: true });
        if (!ok) return;
        S.removeActivity(b.getAttribute('data-act-del'));
        toast('فعالیت حذف شد', 'info');
        paintStats();
        paintTable();
        paintRecent();
      };
    });
    host.querySelectorAll('[data-act-peek]').forEach((b) => {
      b.onclick = () => {
        const a = S.state.activities.find((x) => x.id === b.getAttribute('data-act-peek'));
        const p = S.getPlayer(a.playerId);
        openModal({
          title: a.title || a.type,
          subtitle: `${p ? p.name : ''} — ${J.longDate(a.date)}`,
          body: `<div class="info-grid">
            <div class="info-item"><span>نوع فعالیت</span><b>${esc(a.type)}</b></div>
            <div class="info-item"><span>مدت</span><b>${J.toFa(a.minutes)} دقیقه</b></div>
            <div class="info-item"><span>شدت</span><b>${esc(a.intensity)}</b></div>
            <div class="info-item"><span>کالری</span><b>${J.toFa(a.calories || 0)}</b></div>
            <div class="info-item"><span>نمره کیفی</span><b>${J.toFa(a.score || 0)} از ۱۰</b></div>
          </div>
          ${a.desc ? `<div class="info-item"><span>شرح</span><b style="font-weight:500">${esc(a.desc)}</b></div>` : ''}`,
          footer: `<button class="btn btn-primary" data-close>بستن</button>`,
        });
      };
    });

    hydrateIcons(host);
  };

  const paintRecent = () => {
    const recent = S.activities().slice(0, 6);
    host.querySelector('#actRecent').innerHTML = recent.length ? recent.map((a) => {
      const p = S.getPlayer(a.playerId);
      return `<div class="tl-item"><b>${esc(p ? p.name : '—')} — ${esc(a.title || a.type)}</b><small>${J.toFa(a.date)} • ${J.toFa(a.minutes)} دقیقه • شدت ${esc(a.intensity)}</small></div>`;
    }).join('') : '<p style="color:var(--muted)">موردی ثبت نشده است.</p>';
    hydrateIcons(host);
  };

  host.querySelector('[data-save-act]').onclick = () => {
    const d = readForm(host);
    if (!d.playerId) return toast('بازیکن را انتخاب کنید', 'error');
    if (!J.valid(d.date)) return toast('تاریخ فعالیت نامعتبر است', 'error');
    S.addActivity({ ...d, files: up.ids() });
    toast('فعالیت روزانه ثبت شد', 'success');
    ctx.refresh();
  };

  host.querySelector('[data-reset-act]').onclick = () => ctx.refresh();

  host.querySelector('[data-apply-filter]').onclick = () => {
    filterPlayer = dpValue(host, 'fPlayer') || host.querySelector('[name="fPlayer"]').value;
    from = dpValue(host, 'fFrom');
    to = dpValue(host, 'fTo');
    paintTable();
  };

  paintStats();
  paintTable();
  paintRecent();
}

/* ═══════════════ ۵) گزارش روزانه ═══════════════ */

function parseMetricsText(text) {
  const out = {};
  const t = String(text || '').trim();
  if (!t) return out;
  try {
    const j = JSON.parse(t);
    const m = j.metrics || j;
    S.ANALYSIS_METRICS.forEach((k) => { if (m[k.key] !== undefined && m[k.key] !== '') out[k.key] = Number(m[k.key]); });
    if (j.source) out.__source = String(j.source);
    if (j.date) out.__date = String(j.date);
    return out;
  } catch (e) { /* ورودی CSV */ }
  t.split(/\r?\n/).filter(Boolean).forEach((line) => {
    const parts = line.split(/[,:;\t]+/).map((s) => s.trim());
    if (parts.length < 2) return;
    const found = S.ANALYSIS_METRICS.find((x) => x.key === parts[0] || x.label === parts[0]);
    if (found) out[found.key] = Number(parts[parts.length - 1].replace(/[^\d.\-]/g, ''));
  });
  return out;
}

function simulateDevice(metrics) {
  const out = {};
  S.ANALYSIS_METRICS.forEach((m) => {
    const base = Number(metrics[m.key]) || m.max * 0.6;
    const jitter = 0.92 + Math.random() * 0.16;
    out[m.key] = +(base * jitter).toFixed(1);
  });
  return out;
}

async function renderReport(host, ctx) {
  let tab = 'manager';
  let sel = S.players()[0] ? S.players()[0].id : '';

  host.innerHTML = `
    <div class="card">
      ${sectionHead('گزارش روزانه بازیکن', 'تحلیل عملکرد به دو روش: یادداشت مربی و داده نرم‌افزار تحلیل',
    `<div class="tabs">
        <button class="tab active" data-tab="manager">${icon('user', 15)} یادداشت مربی</button>
        <button class="tab" data-tab="analysis">${icon('chart', 15)} تحلیل نرم‌افزاری</button>
        <button class="tab" data-tab="history">${icon('list', 15)} تاریخچه گزارش‌ها</button>
      </div>`, 'clipboard')}
    </div>
    <div id="repBody"></div>`;

  host.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => {
      tab = b.getAttribute('data-tab');
      host.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
      paint();
    };
  });

  paint();

  function paint() {
    const body = host.querySelector('#repBody');
    if (tab === 'manager') paintManager(body);
    else if (tab === 'analysis') paintAnalysis(body);
    else paintHistory(body);
    hydrateIcons(body);
  }

  /* ── یادداشت مربی ── */
  function paintManager(body) {
    const last = S.reports({ type: 'manager' }).slice(0, 6);
    body.innerHTML = `
      <section class="split">
        <div class="card">
          ${sectionHead('ثبت یادداشت تحلیلی مربی', 'مشاهده و تحلیل شخصی مربی از عملکرد بازیکن', '', 'user')}
          <div class="form-grid cols-2" style="margin-top:14px">
            ${formRow('بازیکن', selectInput('playerId', playerOptions(S.players(), sel)))}
            ${formRow('تاریخ گزارش', datePickerHTML('date', J.todayStr()))}
            ${formRow('عنوان گزارش', textInput('title', 'یادداشت مربی', { placeholder: 'مثال: تحلیل بازی تدارکاتی' }))}
            <div class="field span-2">
              <label>متن تحلیل و یادداشت مربی</label>
              ${textArea('text', '', { placeholder: 'نقاط قوت، نقاط قابل بهبود، توصیه تمرینی...', rows: 5 })}
            </div>
            <div class="field span-2">
              <label>نمره عملکرد مربی: <b id="rateVal" class="grad-text">۸</b> از ۱۰</label>
              <input type="range" class="range" name="rating" min="1" max="10" value="8" />
            </div>
            <div class="field span-2">
              <label>فایل پیوست (اختیاری)</label>
              ${uploadBoxHTML('rep_files', { title: 'افزودن فایل گزارش', accept: '.pdf,.doc,.docx,.ppt,.pptx,.jpg,.png,.mp4,.mkv' })}
            </div>
            <label class="remember span-2"><input type="checkbox" name="sent" checked /> <span>ارسال گزارش به بازیکن</span></label>
          </div>
          <div class="sec-r" style="margin-top:14px">
            <button class="btn btn-primary" data-save-rep>${icon('send', 17)} ثبت و ارسال گزارش</button>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            ${sectionHead('آخرین یادداشت‌ها', 'گزارش‌های ثبت‌شده توسط مربی', '', 'clock')}
            <div class="stack" style="margin-top:12px">
              ${last.length ? last.map((r) => {
      const p = S.getPlayer(r.playerId);
      return `<div class="msg">
                <div class="msg-head">${icon('user', 15)}<b>${esc(p ? p.name : '—')}</b>
                  <span class="tag tag-gold">${icon('star', 12)} ${J.toFa(r.rating)}/۱۰</span>
                  <small>${J.toFa(r.date)}</small></div>
                <p>${esc(r.title)} — ${esc(r.text.slice(0, 140))}${r.text.length > 140 ? '…' : ''}</p>
                <div class="row-actions"><button class="icon-btn sm" data-peek="${r.id}">${icon('eye', 15)}</button>
                <button class="icon-btn sm danger" data-del-rep="${r.id}">${icon('trash', 15)}</button></div>
              </div>`;
    }).join('') : '<p style="color:var(--muted)">یادداشتی ثبت نشده است.</p>'}
            </div>
          </div>
          <div class="alert-box">${icon('info', 18)}<div>یادداشت مربی پس از ثبت، به‌صورت پیام در پنل بازیکن نمایش داده می‌شود و بازیکن می‌تواند متن تحلیل و نمره خود را ببیند.</div></div>
        </div>
      </section>`;

    bindDatePickers(body);
    const up = setupUpload(body, 'rep_files');
    const rate = body.querySelector('.range');
    rate.oninput = () => { body.querySelector('#rateVal').textContent = J.toFa(rate.value); };

    body.querySelector('[data-save-rep]').onclick = () => {
      const d = readForm(body);
      sel = d.playerId;
      if (!d.playerId) return toast('بازیکن را انتخاب کنید', 'error');
      if (!J.valid(d.date)) return toast('تاریخ گزارش نامعتبر است', 'error');
      if (!d.text) return toast('متن تحلیل را وارد کنید', 'error');
      S.addReport({
        playerId: d.playerId,
        date: d.date,
        type: 'manager',
        title: d.title || 'یادداشت مربی',
        text: d.text,
        rating: Number(d.rating),
        files: up.ids(),
        sent: d.sent !== false,
      });
      toast('یادداشت مربی ثبت و برای بازیکن ارسال شد', 'success');
      paint();
      ctx.repaint();
    };
    bindRepListActions(body);
  }

  /* ── تحلیل نرم‌افزاری ── */
  function paintAnalysis(body) {
    const list = S.reports({ type: 'analysis' }).slice(0, 6);
    body.innerHTML = `
      <section class="split">
        <div class="card">
          ${sectionHead('ثبت تحلیل نرم‌افزاری', 'داده‌های اندازه‌گیری‌شده دستگاه تحلیل را وارد یا دریافت کنید', '', 'chart')}
          <div class="form-grid cols-2" style="margin-top:14px">
            ${formRow('بازیکن', selectInput('playerId', playerOptions(S.players(), sel)))}
            ${formRow('تاریخ اندازه‌گیری', datePickerHTML('date', J.todayStr()))}
            ${formRow('نام نرم‌افزار / دستگاه', textInput('source', 'دستگاه تحلیل آرنا اسکن', { placeholder: 'مثال: Catapult / Polar / ...' }))}
          </div>
          <div class="form-section" style="margin-top:14px">
            <h4>${icon('target', 15)} آیتم‌های اندازه‌گیری‌شده</h4>
            <div class="form-grid cols-3" id="metricGrid">${metricFormItems()}</div>
          </div>
          <div class="form-grid cols-2" style="margin-top:14px">
            <div class="field span-2">
              <label>توضیح تحلیل (اختیاری)</label>
              ${textArea('text', '', { placeholder: 'برداشت تحلیلی از اعداد ثبت‌شده...', rows: 2 })}
            </div>
            <div class="field span-2">
              <label>فایل خروجی دستگاه (اختیاری)</label>
              ${uploadBoxHTML('rep_files', { title: 'افزودن فایل تحلیل', accept: '.pdf,.csv,.xlsx,.jpg,.png,.mp4,.mkv' })}
            </div>
            <label class="remember span-2"><input type="checkbox" name="sent" checked /> <span>ارسال گزارش تحلیلی به بازیکن</span></label>
          </div>
          <div class="sec-r" style="margin-top:14px">
            <button class="btn btn-primary" data-save-an>${icon('send', 17)} ثبت و ارسال تحلیل</button>
            <button class="btn btn-ghost" data-clear-metrics>${icon('refresh', 16)} پاک کردن اعداد</button>
          </div>
        </div>

        <div class="stack">
          <div class="card">
            ${sectionHead('پیش‌نمایش تحلیل', 'نمودار راداری اعداد وارد‌شده', '', 'target')}
            <div id="repRadar" style="margin-top:10px"></div>
            <div id="repScore" style="display:grid;place-items:center;margin-top:10px"></div>
          </div>
          <div class="card">
            ${sectionHead('دریافت خودکار از نرم‌افزار تحلیل', 'خروجی نرم‌افزار را در قالب JSON یا CSV اینجا وارد کنید', '', 'download')}
            <div class="field" style="margin-top:12px">
              <label>داده ورودی نرم‌افزار</label>
              ${textArea('importText', '', { placeholder: '{"metrics":{"speed":31.2,"distance":9.4,"passAcc":82,"heart":158}}\nیا\nspeed,31.2\ndistance,9.4\npassAcc,82', rows: 5 })}
            </div>
            <div class="sec-r" style="margin-top:10px">
              <button class="btn btn-sky btn-sm" data-import>${icon('download', 15)} ثبت داده ورودی</button>
              <button class="btn btn-ghost btn-sm" data-simulate title="فقط برای تست">${icon('sparkles', 15)} شبیه‌ساز آزمایشی دستگاه</button>
            </div>
            <p style="color:var(--muted-2);font-size:11.6px;margin-top:9px">دکمه شبیه‌ساز برای آزمون سامانه است و داده واقعی تولید نمی‌کند؛ برای داده واقعی از خروجی نرم‌افزار تحلیل استفاده کنید.</p>
          </div>
        </div>
      </section>

      <section class="card">
        ${sectionHead('آخرین تحلیل‌های ثبت‌شده', 'نتیجه اندازه‌گیری دستگاه‌های تحلیل', '', 'clipboard')}
        <div style="margin-top:14px">
          ${tableHTML(['بازیکن', 'تاریخ', 'منبع', 'امتیاز کل', 'عملیات'], list.map((r) => {
      const p = S.getPlayer(r.playerId);
      return {
        cells: [
          `<div class="cell-user">${avatarHTML(p ? p.name : '—', 32)}<b>${esc(p ? p.name : '—')}</b></div>`,
          J.toFa(r.date),
          esc(r.source || '—'),
          `<b class="grad-text" style="font-size:16px">${J.toFa(S.overallScore(r.metrics))}</b>`,
          `<div class="row-actions"><button class="icon-btn sm" data-peek="${r.id}">${icon('eye', 15)}</button><button class="icon-btn sm danger" data-del-rep="${r.id}">${icon('trash', 15)}</button></div>`,
        ],
      };
    }), { empty: emptyState('chart', 'تحلیلی ثبت نشده', 'برای مشاهده نمودار، اولین تحلیل نرم‌افزاری را ثبت کنید.') })}
        </div>
      </section>`;

    bindDatePickers(body);
    const up = setupUpload(body, 'rep_files');

    const refreshPreview = () => {
      const m = readMetrics(body);
      body.querySelector('#repRadar').innerHTML = radarFromMetrics(m);
      const score = S.overallScore(m);
      body.querySelector('#repScore').innerHTML = `<div style="text-align:center">${scoreRing(score)}<p style="color:var(--muted);font-size:12.6px;margin-top:6px">امتیاز کل محاسبه‌شده</p></div>`;
      hydrateIcons(body);
    };
    body.querySelectorAll('#metricGrid input').forEach((i) => { i.oninput = refreshPreview; });
    refreshPreview();

    const fillMetrics = (metrics, source) => {
      S.ANALYSIS_METRICS.forEach((m) => {
        const el = body.querySelector(`[name="m_${m.key}"]`);
        if (el) el.value = metrics[m.key] !== undefined && metrics[m.key] !== null ? metrics[m.key] : '';
      });
      if (source) body.querySelector('[name="source"]').value = source;
      refreshPreview();
    };

    body.querySelector('[data-import]').onclick = () => {
      const text = body.querySelector('[name="importText"]').value;
      const parsed = parseMetricsText(text);
      const keys = Object.keys(parsed).filter((k) => !k.startsWith('__'));
      if (!keys.length) return toast('داده معتبری در متن ورودی پیدا نشد', 'error');
      fillMetrics(parsed, parsed.__source);
      if (parsed.__date && J.valid(parsed.__date)) {
        const dp = body.querySelector('[name="date"]');
        dp.value = parsed.__date;
      }
      toast(`${J.toFa(keys.length)} آیتم از نرم‌افزار تحلیل دریافت شد`, 'success', 'دریافت داده');
    };

    body.querySelector('[data-simulate]').onclick = () => {
      const pid = body.querySelector('[name="playerId"]').value;
      const last = S.lastAnalysis(pid);
      const sim = simulateDevice(last ? last.metrics : {});
      fillMetrics(sim, 'شبیه‌ساز آزمایشی سامانه');
      toast('داده آزمایشی ساخته شد — برای آزمون سامانه است', 'warn', 'شبیه‌ساز آزمایشی');
    };

    body.querySelector('[data-clear-metrics]').onclick = () => {
      body.querySelectorAll('#metricGrid input').forEach((i) => { i.value = ''; });
      refreshPreview();
    };

    body.querySelector('[data-save-an]').onclick = () => {
      const d = readForm(body);
      sel = d.playerId;
      if (!d.playerId) return toast('بازیکن را انتخاب کنید', 'error');
      if (!J.valid(d.date)) return toast('تاریخ اندازه‌گیری نامعتبر است', 'error');
      const metrics = readMetrics(body);
      if (!Object.keys(metrics).length) return toast('حداقل یک آیتم اندازه‌گیری را وارد کنید', 'error');
      S.addReport({
        playerId: d.playerId,
        date: d.date,
        type: 'analysis',
        title: 'تحلیل عملکرد با نرم‌افزار',
        text: d.text,
        metrics,
        source: d.source,
        files: up.ids(),
        sent: d.sent !== false,
      });
      toast('تحلیل نرم‌افزاری ثبت و برای بازیکن ارسال شد', 'success');
      paint();
      ctx.repaint();
    };

    bindRepListActions(body);
  }

  /* ── تاریخچه ── */
  function paintHistory(body) {
    const all = S.reports();
    body.innerHTML = `
      <section class="card">
        ${sectionHead('تاریخچه گزارش‌های روزانه', `${J.toFa(all.length)} گزارش ثبت‌شده`, '', 'list')}
        <div style="margin-top:14px">
          ${tableHTML(['بازیکن', 'تاریخ', 'نوع گزارش', 'عنوان', 'امتیاز', 'ارسال', 'عملیات'], all.map((r) => {
      const p = S.getPlayer(r.playerId);
      const score = r.type === 'analysis' ? S.overallScore(r.metrics) : (r.rating || 0) * 10;
      return {
        cells: [
          `<div class="cell-user">${avatarHTML(p ? p.name : '—', 32)}<b>${esc(p ? p.name : '—')}</b></div>`,
          J.toFa(r.date),
          r.type === 'analysis' ? badge('تحلیل نرم‌افزاری', 'sky', 'chart') : badge('یادداشت مربی', 'gold', 'user'),
          esc(r.title),
          badge(`${J.toFa(r.type === 'analysis' ? S.overallScore(r.metrics) : r.rating)}/${J.toFa(r.type === 'analysis' ? 100 : 10)}`, 'emerald', 'star'),
          r.sent ? badge('ارسال شد', 'emerald', 'send') : badge('ارسال نشده', 'muted'),
          `<div class="row-actions"><button class="icon-btn sm" data-peek="${r.id}">${icon('eye', 15)}</button><button class="icon-btn sm danger" data-del-rep="${r.id}">${icon('trash', 15)}</button></div>`,
        ],
      };
    }), { empty: emptyState('clipboard', 'گزارشی ثبت نشده', 'با ثبت گزارش در تب‌های دیگر، تاریخچه اینجا نمایش داده می‌شود.') })}
        </div>
      </section>`;
    bindRepListActions(body);
  }

  function bindRepListActions(scope) {
    scope.querySelectorAll('[data-peek]').forEach((b) => {
      b.onclick = () => openReportModal(b.getAttribute('data-peek'));
    });
    scope.querySelectorAll('[data-del-rep]').forEach((b) => {
      b.onclick = async () => {
        const ok = await confirmBox({ title: 'حذف گزارش', text: 'این گزارش از سوابق بازیکن حذف می‌شود.', okText: 'حذف کن', danger: true });
        if (!ok) return;
        S.removeReport(b.getAttribute('data-del-rep'));
        toast('گزارش حذف شد', 'info');
        paint();
      };
    });
    hydrateIcons(scope);
  }
}

async function openReportModal(id) {
  const r = S.reports().find((x) => x.id === id);
  if (!r) return;
  const p = S.getPlayer(r.playerId);
  const metas = await getFilesMeta(r.files);
  const body = `
    <div class="info-grid">
      <div class="info-item"><span>بازیکن</span><b>${esc(p ? p.name : '—')}</b></div>
      <div class="info-item"><span>تاریخ</span><b>${J.toFa(r.date)}</b></div>
      <div class="info-item"><span>نوع گزارش</span><b>${r.type === 'analysis' ? 'تحلیل نرم‌افزاری' : 'یادداشت مربی'}</b></div>
      <div class="info-item"><span>${r.type === 'analysis' ? 'امتیاز کل' : 'نمره مربی'}</span><b>${r.type === 'analysis' ? J.toFa(S.overallScore(r.metrics)) + ' از ۱۰۰' : J.toFa(r.rating) + ' از ۱۰'}</b></div>
    </div>
    ${r.source ? `<div class="info-item"><span>منبع داده</span><b>${esc(r.source)}</b></div>` : ''}
    ${r.text ? `<div class="info-item"><span>متن تحلیل</span><b style="font-weight:500">${esc(r.text)}</b></div>` : ''}
    ${r.metrics ? `<div class="split"><div>${radarFromMetrics(r.metrics)}</div>
      <div class="legend">${S.ANALYSIS_METRICS.filter((m) => r.metrics[m.key] !== undefined).map((m) => `<div class="legend-row">${icon(m.icon, 15)}<span>${esc(m.label)}</span><b>${J.toFa(r.metrics[m.key])}</b></div>`).join('')}</div></div>` : ''}
    ${metas.length ? `<div class="stack gap-sm">${metas.map((m) => fileRowHTML(m)).join('')}</div>` : ''}`;

  const m = openModal({
    title: r.title,
    subtitle: `${p ? p.name : ''} — ${J.longDate(r.date)}`,
    wide: !!r.metrics,
    body,
    footer: `<button class="btn btn-primary" data-close>بستن</button>`,
    onMount(api) { bindFileButtons(api.root); },
  });
  return m;
}

/* ═══════════════ ۶) شهریه ═══════════════ */

async function renderTuition(host, ctx) {
  let tab = 'matrix';

  host.innerHTML = `
    <div class="card">
      ${sectionHead('مدیریت شهریه', 'وضعیت پرداخت ماهانه بازیکنان و تایید رسیدهای واریزی', `
        <div class="tabs">
          <button class="tab active" data-tab="matrix">${icon('grid', 15)} ماتریس شهریه</button>
          <button class="tab" data-tab="pending">${icon('wallet', 15)} رسیدهای در انتظار (${J.toFa(S.pendingTuitionList().length)})</button>
          <button class="tab" data-tab="debtors">${icon('alert', 15)} بدهکاران</button>
        </div>`, 'wallet')}
    </div>
    <section class="grid g-4" id="tuiStats"></section>
    <div id="tuiBody"></div>`;

  host.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => {
      tab = b.getAttribute('data-tab');
      host.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
      paint();
    };
  });

  paint();

  function paint() {
    paintStats();
    const body = host.querySelector('#tuiBody');
    if (tab === 'matrix') paintMatrix(body);
    else if (tab === 'pending') paintPending(body);
    else paintDebtors(body);
    hydrateIcons(host);
  }

  function paintStats() {
    const list = S.players();
    const stats = { green: 0, gold: 0, red: 0, income: 0 };
    const cur = J.monthKey(J.todayStr());
    list.forEach((p) => {
      const st = S.tuitionStatus(p.id);
      stats[st.color] = (stats[st.color] || 0) + 1;
      const rec = S.tuitionRecord(p.id, cur);
      if (rec && rec.status === 'paid') stats.income += rec.amount || 0;
    });
    host.querySelector('#tuiStats').innerHTML = [
      statCard({ label: 'شهریه تسویه‌شده', value: J.toFa(stats.green || 0), sub: 'بازیکن با وضعیت سبز', ico: 'check', tone: 'emerald' }),
      statCard({ label: 'در انتظار تایید / جاری', value: J.toFa(stats.gold || 0), sub: 'وضعیت زرد', ico: 'clock', tone: 'gold' }),
      statCard({ label: 'بدهی بیش از دو ماه', value: J.toFa(stats.red || 0), sub: 'حساب غیرفعال شده', ico: 'lock', tone: 'red' }),
      statCard({ label: `درآمد ${J.monthLabel(cur)}`, value: money(stats.income), sub: 'ریال — جمع پرداخت‌های تاییدشده', ico: 'money', tone: 'violet' }),
    ].join('');
  }

  function monthColumns() {
    const all = [];
    S.players().forEach((p) => S.tuitionStatus(p.id).months.forEach((m) => { if (!all.includes(m)) all.push(m); }));
    return all.sort();
  }

  function paintMatrix(body) {
    const cols = monthColumns();
    const list = S.players();
    body.innerHTML = `
      <section class="card">
        ${sectionHead('ماتریس پرداخت شهریه', 'سبز: پرداخت تاییدشده — زرد: در انتظار تایید — قرمز: پرداخت نشده',
    `<div class="kpi-row">
          <span class="tag tag-emerald">تسویه</span><span class="tag tag-gold">در انتظار</span><span class="tag tag-red">بدهی</span>
        </div>`, 'grid')}
        <div class="tui-grid" style="margin-top:16px">
          ${cols.length ? `<table class="tui-table">
            <thead><tr><th>بازیکن</th>${cols.map((c) => `<th>${esc(J.monthLabel(c))}</th>`).join('')}<th>وضعیت</th><th>مانده بدهی</th></tr></thead>
            <tbody>
              ${list.map((p) => {
      const st = S.tuitionStatus(p.id);
      const totalDebt = st.totalDebt;
      return `<tr>
                  <td><div class="tui-name">${avatarHTML(p.name, 34)}<div><b>${esc(p.name)}</b><br><small style="color:var(--muted-2)">${esc(p.position || '')}</small></div></div></td>
                  ${cols.map((c) => {
        const rec = S.tuitionRecord(p.id, c);
        const stat = rec ? rec.status : 'unpaid';
        const cls = stat === 'paid' ? 'paid' : stat === 'pending' ? 'pending' : 'unpaid';
        const txt = stat === 'paid' ? icon('check', 16) : stat === 'pending' ? icon('clock', 16) : icon('close', 16);
        return `<td><button class="tui-cell ${cls}" data-cell="${p.id}|${c}" title="${esc(J.monthLabel(c))}">${txt}</button></td>`;
      }).join('')}
                  <td><span class="tui-status-dot dot-${st.color}"></span> ${st.color === 'red' ? 'غیرفعال' : st.color === 'gold' ? 'جاری' : 'فعال'}</td>
                  <td>${totalDebt ? `<b style="color:#ff9fab">${money(totalDebt)}</b>` : '<span style="color:var(--muted-2)">—</span>'}</td>
                </tr>`;
    }).join('')}
            </tbody>
          </table>` : emptyState('wallet', 'بازیکنی وجود ندارد', 'ابتدا از بخش ثبت‌نام بازیکن اضافه کنید.')}
        </div>
      </section>

      <div class="alert-box">
        ${icon('alert', 18)}
        <div><b>قانون غیرفعال‌سازی خودکار:</b> هر بازیکنی که دو ماه شهریه واریز نکند و وضعیت او سبز نشود، در ماتریس قرمز می‌ماند و رمز عبور حساب کاربری‌اش به صورت خودکار غیرفعال می‌شود. با تایید رسید جدید، حساب به‌طور خودکار فعال خواهد شد.</div>
      </div>`;

    body.querySelectorAll('[data-cell]').forEach((b) => {
      b.onclick = () => {
        const [pid, month] = b.getAttribute('data-cell').split('|');
        openTuitionModal(S.getPlayer(pid), month, paint);
      };
    });
  }

  function paintPending(body) {
    const pend = S.pendingTuitionList();
    body.innerHTML = `
      <section class="card">
        ${sectionHead('رسیدهای در انتظار تایید', 'عکس رسید ارسالی بازیکن را بررسی و مبلغ را ثبت کنید', '', 'wallet')}
        <div class="grid g-auto-lg" style="margin-top:16px">
          ${pend.length ? pend.map((x) => `<div class="card hover" data-receipt="${x.player.id}|${x.month}">
            <div class="sec-head">
              <div class="sec-t">${avatarHTML(x.player.name, 42)}
                <div><h3 style="font-size:14.6px">${esc(x.player.name)}</h3><p>${J.monthLabel(x.month)} • مبلغ پیشنهادی: ${money(x.player.monthlyFee)} ریال</p></div>
              </div>
              ${badge('در انتظار تایید', 'gold', 'clock')}
            </div>
            <div style="margin-top:12px" data-receipt-box></div>
            <div class="sec-r" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" data-approve="${x.player.id}|${x.month}">${icon('check', 15)} تایید و ثبت مبلغ</button>
              <button class="btn btn-ghost btn-sm" data-reject="${x.player.id}|${x.month}">${icon('close', 15)} رد رسید</button>
            </div>
          </div>`).join('') : emptyState('check', 'رسید در انتظاری وجود ندارد', 'همه رسیدهای ارسالی بررسی شده‌اند.')}
        </div>
      </section>`;

    body.querySelectorAll('[data-receipt]').forEach(async (card) => {
      const [pid, month] = card.getAttribute('data-receipt').split('|');
      const rec = S.tuitionRecord(pid, month);
      const box = card.querySelector('[data-receipt-box]');
      if (rec && rec.receiptFile) {
        const url = await getFileURL(rec.receiptFile);
        box.innerHTML = url
          ? `<img src="${url}" style="width:100%;border-radius:14px;border:1px solid var(--line);cursor:zoom-in" data-zoom="${rec.receiptFile}" alt="رسید" />`
          : '<p style="color:var(--muted-2)">فایل رسید در دسترس نیست.</p>';
        const img = box.querySelector('[data-zoom]');
        if (img) img.onclick = () => previewFileById(rec.receiptFile, 'رسید واریز شهریه');
      } else {
        box.innerHTML = '<div class="alert-box">' + icon('info', 16) + '<div>رسیدی به این ماه پیوست نشده است؛ می‌توانید پرداخت نقدی را مستقیم ثبت کنید.</div></div>';
      }
    });

    body.querySelectorAll('[data-approve]').forEach((b) => {
      b.onclick = () => {
        const [pid, month] = b.getAttribute('data-approve').split('|');
        approveFlow(S.getPlayer(pid), month, paint);
      };
    });
    body.querySelectorAll('[data-reject]').forEach((b) => {
      b.onclick = async () => {
        const [pid, month] = b.getAttribute('data-reject').split('|');
        const reason = await promptBox({ title: 'رد رسید', label: 'دلیل رد رسید (برای بازیکن ارسال می‌شود)', value: 'مبلغ واریزی با شهریه ماه مورد نظر مطابقت ندارد.' });
        if (!reason) return;
        S.rejectTuition(pid, month, reason);
        toast('رسید رد شد و اطلاع‌رسانی انجام شد', 'warn');
        paint();
        ctx.repaint();
      };
    });
  }

  function paintDebtors(body) {
    const rows = S.players().map((p) => ({ p, st: S.tuitionStatus(p.id) })).filter((x) => x.st.color !== 'green');
    body.innerHTML = `
      <section class="card">
        ${sectionHead('بازیکنان بدهکار و در انتظار تایید', 'یادآوری شهریه را برای والدین ارسال کنید', rows.length ? `<button class="btn btn-gold btn-sm" data-remind-all>${icon('send', 15)} ارسال یادآوری به همه</button>` : '', 'alert')}
        <div style="margin-top:14px">
          ${tableHTML(['بازیکن', 'ماه‌های پرداخت‌نشده', 'مانده بدهی', 'وضعیت حساب', 'عملیات'], rows.map((x) => ({
      cells: [
        `<div class="cell-user">${avatarHTML(x.p.name, 34)}<div><b>${esc(x.p.name)}</b><small>${esc(x.p.phone || '')}</small></div></div>`,
        `<div class="chips">${x.st.overdue.map((m) => `<span class="tag tag-red">${esc(J.monthLabel(m))}</span>`).join('')}${x.st.pending.map((m) => `<span class="tag tag-gold">${esc(J.monthLabel(m))}</span>`).join('') || ''}</div>`,
        money(x.st.totalDebt),
        x.p.active === false ? badge('غیرفعال', 'red', 'lock') : badge('فعال', 'emerald', 'shieldCheck'),
        `<div class="row-actions">
           <button class="btn btn-ghost btn-sm" data-remind="${x.p.id}">${icon('send', 14)} یادآوری</button>
           <button class="btn btn-primary btn-sm" data-quick-pay="${x.p.id}">${icon('wallet', 14)} ثبت پرداخت</button>
         </div>`,
      ],
    })), { empty: emptyState('check', 'بدهکاری وجود ندارد', 'شهریه همه بازیکنان تسویه یا در حال بررسی است.') })}
        </div>
      </section>`;

    body.querySelectorAll('[data-remind]').forEach((b) => {
      b.onclick = () => {
        const p = S.getPlayer(b.getAttribute('data-remind'));
        const st = S.tuitionStatus(p.id);
        S.sendMessage({
          playerId: p.id,
          audience: 'parent',
          kind: 'tuition',
          title: 'یادآوری پرداخت شهریه',
          body: `والد گرامی، شهریه ${st.overdue.map((m) => J.monthLabel(m)).join('، ') || 'ماه جاری'} پرداخت نشده است. لطفاً در اسرع وقت نسبت به واریز اقدام کنید. توجه: عدم پرداخت دو ماه باعث غیرفعال شدن حساب کاربری بازیکن می‌شود.`,
        });
        S.save();
        toast(`یادآوری برای والدین ${p.name} ارسال شد`);
        ctx.repaint();
      };
    });

    const all = body.querySelector('[data-remind-all]');
    if (all) {
      all.onclick = async () => {
        const ok = await confirmBox({ title: 'ارسال یادآوری گروهی', text: `برای والدین ${J.toFa(rows.length)} بازیکن بدهکار پیام یادآوری ارسال شود؟`, okText: 'ارسال کن', ico: 'send' });
        if (!ok) return;
        S.sendMany(rows.map((x) => x.p.id), {
          audience: 'parent',
          kind: 'tuition',
          title: 'یادآوری پرداخت شهریه باشگاه',
          body: 'والد گرامی، شهریه معوق بازیکن شما پرداخت نشده است. لطفاً در اسرع وقت اقدام فرمایید تا حساب کاربری غیرفعال نشود.',
        });
        toast('یادآوری‌ها ارسال شد', 'success');
        ctx.repaint();
      };
    }

    body.querySelectorAll('[data-quick-pay]').forEach((b) => {
      b.onclick = () => {
        const p = S.getPlayer(b.getAttribute('data-quick-pay'));
        const st = S.tuitionStatus(p.id);
        const month = st.overdue[0] || st.pending[0] || J.monthKey(J.todayStr());
        openTuitionModal(p, month, paint);
      };
    });
  }

  if (window.__tuiOpenCell) window.__tuiOpenCell = null;
}

async function openTuitionModal(player, month, done) {
  const rec = S.tuitionRecord(player, month);
  const status = rec ? rec.status : 'unpaid';
  const label = status === 'paid' ? 'پرداخت تاییدشده' : status === 'pending' ? 'در انتظار تایید' : 'پرداخت نشده';
  const metas = rec && rec.receiptFile ? await getFilesMeta([rec.receiptFile]) : [];

  const body = `
    <div class="info-grid">
      <div class="info-item"><span>بازیکن</span><b>${esc(player.name)}</b></div>
      <div class="info-item"><span>ماه</span><b>${esc(J.monthLabel(month))}</b></div>
      <div class="info-item"><span>وضعیت</span><b>${label}</b></div>
      <div class="info-item"><span>مبلغ شهریه ماهانه</span><b>${money(player.monthlyFee)} ریال</b></div>
      ${rec && rec.amount ? `<div class="info-item"><span>مبلغ ثبت‌شده</span><b>${money(rec.amount)} ریال</b></div>` : ''}
      ${rec && rec.submittedAt ? `<div class="info-item"><span>زمان ارسال رسید</span><b>${J.toFa(rec.submittedAt.slice(0, 10))}</b></div>` : ''}
    </div>
    ${metas.length ? `<div class="stack gap-sm" data-receipt-files>${metas.map((m) => fileRowHTML(m)).join('')}</div>` : '<div class="alert-box">' + icon('info', 16) + '<div>رسیدی برای این ماه پیوست نشده است.</div></div>'}
    ${rec && rec.note ? `<div class="info-item"><span>توضیحات</span><b style="font-weight:500">${esc(rec.note)}</b></div>` : ''}
    <div class="form-grid cols-2">
      ${formRow('مبلغ ثبت پرداخت (ریال)', textInput('amount', rec && rec.amount ? rec.amount : player.monthlyFee, { type: 'number' }))}
    </div>`;

  const footer = `
    <button class="btn btn-ghost" data-close>بستن</button>
    ${status !== 'paid' ? `<button class="btn btn-primary" data-ok>${icon('check', 16)} تایید و ثبت پرداخت</button>` : `<button class="btn btn-outline" data-undo>${icon('refresh', 16)} لغو تایید</button>`}
    ${status === 'pending' ? `<button class="btn btn-ghost" data-reject>${icon('close', 16)} رد رسید</button>` : ''}`;

  openModal({
    title: `شهریه ${J.monthLabel(month)}`,
    subtitle: player.name,
    body,
    footer,
    onMount(api) {
      bindFileButtons(api.root);
      const ok = api.root.querySelector('[data-ok]');
      if (ok) {
        ok.onclick = () => {
          const amount = Number(api.root.querySelector('[name="amount"]').value) || player.monthlyFee;
          S.approveTuition(player.id, month, amount);
          toast(`شهریه ${J.monthLabel(month)} برای ${player.name} تایید شد`, 'success', 'پرداخت ثبت شد');
          api.close();
          done();
        };
      }
      const undo = api.root.querySelector('[data-undo]');
      if (undo) {
        undo.onclick = async () => {
          const c = await confirmBox({ title: 'لغو تایید پرداخت', text: 'وضعیت این ماه به «پرداخت نشده» بازمی‌گردد.', okText: 'لغو کن', danger: true });
          if (!c) return;
          S.setTuition(player.id, month, { status: 'unpaid', amount: 0 });
          toast('وضعیت پرداخت به‌روزرسانی شد', 'info');
          api.close();
          done();
        };
      }
      const rej = api.root.querySelector('[data-reject]');
      if (rej) {
        rej.onclick = async () => {
          const reason = await promptBox({ title: 'رد رسید', label: 'دلیل رد (برای بازیکن ارسال می‌شود)', value: 'رسید ارسالی مورد تایید نیست.' });
          if (!reason) return;
          S.rejectTuition(player.id, month, reason);
          toast('رسید رد شد', 'warn');
          api.close();
          done();
        };
      }
    },
  });
}

async function approveFlow(player, month, done) {
  const amount = await promptBox({
    title: `تایید پرداخت شهریه ${J.monthLabel(month)}`,
    label: `مبلغ واریزی (ریال) — بازیکن: ${player.name}`,
    value: String(player.monthlyFee),
    type: 'number',
    okText: 'تایید و ثبت',
  });
  if (!amount) return;
  S.approveTuition(player.id, month, Number(amount));
  toast('پرداخت تایید و به والدین اطلاع داده شد', 'success');
  if (done) done();
}

/* ═══════════════ ۷) برنامه سالانه ═══════════════ */

async function renderAnnual(host, ctx) {
  let sel = S.players()[0] ? S.players()[0].id : '';
  let year = J.today().jy;
  let filterPlayer = sel;

  paint();

  function paint() {
    const p = S.getPlayer(sel);
    if (!p) {
      host.innerHTML = `<div class="card">${sectionHead('برنامه سالانه', 'بازیکن را انتخاب کنید', '', 'grid')}</div>
        <div id="anGrid">${playerGrid(S.players())}</div>`;
      bindPicks(paintPicker);
      return;
    }
    const sum = S.annualSummary(p.id);
    host.innerHTML = `
      <div class="card">
        <div class="sec-head">
          <div class="sec-t">
            <span class="sec-ic">${icon('grid', 18)}</span>
            <div>
              <h3>تقویم سالانه تمرین — ${esc(p.name)}</h3>
              <p>${J.toFa(sum.total)} روز برنامه‌ریزی‌شده • ${J.toFa(sum.visible)} روز قابل مشاهده برای بازیکن • ${J.toFa(sum.hidden)} روز پنهان • ${J.toFa(sum.files)} فایل پیوست</p>
            </div>
          </div>
          <div class="sec-r">
            <div class="input-wrap plain" style="min-width:200px">${icon('search', 16)}<select id="anPlayer">${playerOptions(S.players(), sel)}</select></div>
            <div class="year-nav">
              <button class="icon-btn" data-year="-1">${icon('chevronRight', 17)}</button>
              <b>${J.toFa(year)}</b>
              <button class="icon-btn" data-year="1">${icon('chevronLeft', 17)}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="chips" style="margin-bottom:14px">
          <span class="tag tag-sky">${icon('grid', 13)} روز دارای برنامه</span>
          <span class="tag tag-gold">${icon('lock', 13)} برنامه پنهان از بازیکن</span>
          <span class="tag tag-emerald">${icon('check', 13)} امروز</span>
        </div>
        <div class="cal-months">
          ${Array.from({ length: 12 }, (_, i) => monthBox(year, i + 1, p.id)).join('')}
        </div>
      </div>`;

    host.querySelector('#anPlayer').onchange = (e) => { sel = e.target.value; paint(); };
    host.querySelectorAll('[data-year]').forEach((b) => {
      b.onclick = () => { year += parseInt(b.getAttribute('data-year'), 10); paint(); };
    });
    host.querySelectorAll('[data-day]').forEach((c) => {
      c.onclick = () => {
        const date = c.getAttribute('data-day');
        openAnnualModal(S.getPlayer(sel), date, paint);
      };
    });
    hydrateIcons(host);
  }

  function monthBox(y, m, playerId) {
    const len = J.monthLength(y, m);
    const first = J.weekDay(y, m, 1);
    let cells = '';
    for (let i = 0; i < first; i += 1) cells += '<span class="cal-cell mute"></span>';
    let planned = 0;
    for (let d = 1; d <= len; d += 1) {
      const ds = J.fmt(y, m, d);
      const plan = S.annualPlan(playerId, ds);
      if (plan) planned += 1;
      const cls = [
        'cal-cell clickable',
        plan ? (plan.visible ? 'has' : 'has-hidden') : '',
        ds === J.todayStr() ? 'today' : '',
      ].filter(Boolean).join(' ');
      cells += `<div class="${cls}" data-day="${ds}" title="${plan ? esc(plan.title) : 'بدون برنامه'}">
        <b>${J.toFa(d)}</b>${plan ? '<span class="dot"></span>' : ''}
      </div>`;
    }
    return `<div class="month-box">
      <h5>${esc(J.J_MONTHS[m - 1])} <span>${J.toFa(planned)} روز برنامه</span></h5>
      <div class="cal-grid">
        ${J.J_WEEK_SHORT.map((w) => `<span class="cal-dow">${w}</span>`).join('')}
        ${cells}
      </div>
    </div>`;
  }
}

function openAnnualModal(player, date, done) {
  const plan = S.annualPlan(player.id, date);
  const body = `
    <div class="form-grid cols-2">
      ${formRow('عنوان تمرین روز', textInput('title', plan ? plan.title : '', { placeholder: 'مثال: تمرین تاکتیکی تیمی' }))}
      <div class="field">
        <label>تاریخ</label>
        <div class="input-wrap plain"><input type="text" value="${esc(J.longDate(date))}" readonly /></div>
      </div>
      <div class="field span-2">
        <label>توضیحات</label>
        ${textArea('desc', plan ? plan.desc : '', { placeholder: 'شرح تمرین، ساعت و نکات مورد نیاز...', rows: 3 })}
      </div>
      <div class="field span-2">
        <label>فایل‌های تمرین (word / pptx / mkv)</label>
        ${uploadBoxHTML('an_files', { title: 'افزودن فایل تمرین این روز', accept: '.doc,.docx,.ppt,.pptx,.pdf,.mkv,.mp4,.mov,.png,.jpg' })}
      </div>
      <label class="remember span-2"><input type="checkbox" name="visible" ${!plan || plan.visible ? 'checked' : ''} /> <span>مجوز مشاهده این روز برای بازیکن (در صورت غیرفعال بودن، بازیکن این تمرین را نمی‌بیند)</span></label>
    </div>`;

  openModal({
    title: plan ? 'ویرایش برنامه سالانه' : 'ثبت برنامه سالانه',
    subtitle: `${player.name} — ${J.longDate(date)}`,
    wide: true,
    body,
    footer: `<button class="btn btn-ghost" data-close>انصراف</button>
      ${plan ? '<button class="btn btn-danger" data-del>' + icon('trash', 16) + ' حذف برنامه این روز</button>' : ''}
      <button class="btn btn-primary" data-save>${icon('check', 17)} ذخیره و ارسال</button>`,
    onMount(api) {
      const up = setupUpload(api.root, 'an_files');
      if (plan && plan.files && plan.files.length) {
        up.__seed = plan.files;
        // نمایش فایل‌های قبلی
        const box = api.root.querySelector('[data-upload="an_files"]');
        box.__files = [];
        getFilesMeta(plan.files).then((metas) => {
          metas.forEach((m) => box.__files.push(m));
          paintUploadList(api.root, 'an_files', box.__files, { removable: true });
          bindFileButtons(box);
        });
      }
      api.root.querySelector('[data-save]').onclick = () => {
        const d = readForm(api.root);
        if (!d.title) return toast('عنوان تمرین را وارد کنید', 'error');
        S.setAnnualPlan(player.id, date, { title: d.title, desc: d.desc, files: up.ids(), visible: d.visible !== false });
        toast('برنامه سالانه ذخیره و برای بازیکن ارسال شد', 'success');
        api.close();
        done();
      };
      const del = api.root.querySelector('[data-del]');
      if (del) {
        del.onclick = async () => {
          const ok = await confirmBox({ title: 'حذف برنامه این روز', text: 'برنامه و فایل‌های این روز حذف می‌شود.', okText: 'حذف کن', danger: true });
          if (!ok) return;
          S.removeAnnualPlan(player.id, date);
          toast('برنامه سالانه حذف شد', 'info');
          api.close();
          done();
        };
      }
    },
  });
}

/* ═══════════════ ۸) پروفایل بازیکنان ═══════════════ */

async function renderProfiles(host, ctx) {
  let q = '';
  let filter = 'all';

  paint();

  function list() {
    return S.players().filter((p) => {
      const st = S.tuitionStatus(p.id);
      if (filter === 'active' && p.active === false) return false;
      if (filter === 'inactive' && p.active !== false) return false;
      if (filter === 'debtor' && st.color !== 'red') return false;
      if (q && !(p.name.includes(q) || p.nationalId.includes(J.toEn(q)) || (p.fatherName || '').includes(q))) return false;
      return true;
    });
  }

  function paint() {
    host.innerHTML = `
      <div class="card">
        ${sectionHead('پروفایل بازیکنان باشگاه', 'مشخصات فردی ثبت‌شده در زمان ثبت‌نام و مدیریت حساب‌ها',
    `<div class="input-wrap plain" style="min-width:230px">${icon('search', 16)}<input type="text" id="pfSearch" value="${esc(q)}" placeholder="جستجوی نام، نام پدر یا کد ملی" /></div>
         <button class="btn btn-primary btn-sm" data-new>${icon('plus', 15)} ثبت‌نام بازیکن</button>`, 'idcard')}
        <div class="chips" style="margin-top:14px">
          ${[['all', 'همه بازیکنان'], ['active', 'حساب فعال'], ['inactive', 'حساب غیرفعال'], ['debtor', 'بدهکار']]
        .map(([k, l]) => `<button class="chip ${filter === k ? 'active' : ''}" data-filter="${k}">${l}</button>`).join('')}
          <span class="chip">${icon('users', 13)} ${J.toFa(list().length)} مورد</span>
        </div>
      </div>
      <div id="pfGrid">${playerList(list())}</div>`;

    const search = host.querySelector('#pfSearch');
    search.oninput = () => { q = search.value.trim(); repaintGrid(); };
    host.querySelectorAll('[data-filter]').forEach((b) => {
      b.onclick = () => {
        filter = b.getAttribute('data-filter');
        host.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('active', x === b));
        repaintGrid();
      };
    });
    host.querySelector('[data-new]').onclick = () => ctx.go('register');
    repaintGrid();
  }

  function repaintGrid() {
    host.querySelector('#pfGrid').innerHTML = playerList(list());
    bindProfileActions(host, () => paint(), ctx);
    hydrateIcons(host);
  }
}

function bindProfileActions(scope, refresh, ctx) {
  scope.querySelectorAll('[data-open-profile]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      openProfileModal(S.getPlayer(b.getAttribute('data-open-profile')), ctx, refresh);
    };
  });
  scope.querySelectorAll('[data-edit-player]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      openPlayerForm(S.getPlayer(b.getAttribute('data-edit-player')), refresh);
    };
  });
  scope.querySelectorAll('[data-pick]').forEach((c) => {
    if (c.dataset.bound) return;
    c.dataset.bound = '1';
    c.onclick = () => openProfileModal(S.getPlayer(c.getAttribute('data-pick')), ctx, refresh);
  });
}

async function openProfileModal(player, ctx, refresh) {
  if (!player) return;
  const att = S.attendanceSummary(player.id);
  const st = S.tuitionStatus(player.id);
  const plans = S.dailyPlans(player.id);
  const reps = S.reports({ playerId: player.id });
  const lastAn = S.lastAnalysis(player.id);
  const info = [
    ['تاریخ ثبت‌نام', J.toFa(player.registerDate)],
    ['نام و نام خانوادگی', player.name],
    ['نام پدر', player.fatherName || '—'],
    ['کد ملی', J.toFa(player.nationalId)],
    ['تاریخ تولد', J.toFa(player.birthDate)],
    ['آدرس منزل', player.address || '—'],
    ['تاریخ ثبت بیمه ورزشی', J.toFa(player.insuranceDate)],
    ['پست بازی', player.position || '—'],
    ['تلفن همراه', J.toFa(player.phone || '—')],
    ['مبلغ شهریه ماهانه', `${money(player.monthlyFee)} ریال`],
    ['رمز عبور اختصاصی', J.toFa(player.password)],
    ['وضعیت حساب', player.active === false ? 'غیرفعال (بدهی شهریه)' : 'فعال'],
  ];

  const body = `
    <div class="card tight" style="display:flex;gap:14px;align-items:center;background:rgba(255,255,255,.03)">
      ${avatarHTML(player.name, 68, '', player.photo)}
      <div style="flex:1;min-width:0">
        <h3 style="font-size:17px">${esc(player.name)}</h3>
        <p style="color:var(--muted);font-size:12.6px">${esc(player.position || 'بازیکن')} • کد ملی ${J.toFa(player.nationalId)}</p>
      </div>
      <div style="display:grid;gap:6px;justify-items:end">
        <span class="tui-status-dot dot-${st.color}"></span>
        ${player.active === false ? badge('غیرفعال', 'red', 'lock') : badge('فعال', 'emerald', 'shieldCheck')}
      </div>
    </div>

    <div class="grid g-3">
      <div class="card tight" style="text-align:center">${progressBar(att.percent, att.percent >= 70 ? 'emerald' : 'gold', 'درصد حضور')}<small style="color:var(--muted-2);display:block;margin-top:8px">${J.toFa(att.present)} حاضر • ${J.toFa(att.absent)} غایب</small></div>
      <div class="card tight" style="text-align:center"><b style="font-size:20px" class="grad-text">${J.toFa(plans.length)}</b><div style="color:var(--muted);font-size:12px">برنامه روزانه</div></div>
      <div class="card tight" style="text-align:center"><b style="font-size:20px" class="grad-text">${J.toFa(reps.length)}</b><div style="color:var(--muted);font-size:12px">گزارش ثبت‌شده</div></div>
    </div>

    ${lastAn ? `<div class="card tight"><div class="split"><div>${radarFromMetrics(lastAn.metrics)}</div>
      <div class="legend"><div class="legend-row">${icon('star', 15)}<span>آخرین امتیاز تحلیل</span><b>${J.toFa(S.overallScore(lastAn.metrics))}/۱۰۰</b></div>
      <div class="legend-row">${icon('clock', 15)}<span>تاریخ تحلیل</span><b>${J.toFa(lastAn.date)}</b></div></div></div></div>` : ''}

    <div class="info-grid">${info.map(([k, v]) => `<div class="info-item"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>

    ${st.overdue.length ? `<div class="alert-box red">${icon('alert', 18)}<div><b>بدهی شهریه:</b> ${st.overdue.map((m) => esc(J.monthLabel(m))).join('، ')} — جمع ${money(st.totalDebt)} ریال. در صورت رسیدن به دو ماه، حساب غیرفعال می‌شود.</div></div>` : ''}`;

  const m = openModal({
    title: 'پروفایل بازیکن',
    subtitle: 'مشخصات فردی ثبت‌شده در باشگاه',
    wide: true,
    body,
    footer: `
      <button class="btn btn-ghost" data-close>بستن</button>
      <button class="btn btn-outline" data-plans>${icon('calendar', 16)} برنامه‌های تمرینی</button>
      <button class="btn btn-sky" data-pass>${icon('key', 16)} تغییر رمز</button>
      <button class="btn ${player.active === false ? 'btn-gold' : 'btn-ghost'}" data-active>${icon(player.active === false ? 'check' : 'lock', 16)} ${player.active === false ? 'فعال‌سازی حساب' : 'غیرفعال‌سازی حساب'}</button>
      <button class="btn btn-primary" data-edit>${icon('edit', 16)} ویرایش اطلاعات</button>
      <button class="btn btn-danger" data-del>${icon('trash', 16)} حذف بازیکن</button>`,
    onMount(api) {
      hydrateIcons(api.root);
      api.root.querySelector('[data-edit]').onclick = () => { api.close(); openPlayerForm(player, refresh); };
      api.root.querySelector('[data-plans]').onclick = () => { api.close(); if (ctx && ctx.go) ctx.go('daily'); };
      api.root.querySelector('[data-pass]').onclick = async () => {
        const np = await promptBox({ title: 'تغییر رمز اختصاصی بازیکن', label: `رمز جدید برای ${player.name}`, value: player.password });
        if (!np) return;
        S.updatePlayer(player.id, { password: np });
        toast('رمز عبور بازیکن تغییر کرد', 'success');
        api.close();
        if (refresh) refresh();
      };
      api.root.querySelector('[data-active]').onclick = () => {
        const next = player.active === false;
        S.updatePlayer(player.id, { active: next });
        S.sendMessage({
          playerId: player.id,
          audience: 'parent',
          kind: 'tuition',
          title: next ? 'فعال‌سازی حساب کاربری' : 'غیرفعال‌سازی حساب کاربری',
          body: next
            ? 'حساب کاربری بازیکن توسط مدیر باشگاه فعال شد.'
            : 'حساب کاربری بازیکن به دلیل بدهی شهریه توسط مدیر باشگاه غیرفعال شد. لطفاً با باشگاه تماس بگیرید.',
        });
        S.save();
        toast(next ? 'حساب فعال شد' : 'حساب غیرفعال شد', next ? 'success' : 'warn');
        api.close();
        if (refresh) refresh();
      };
      api.root.querySelector('[data-del]').onclick = async () => {
        const ok = await confirmBox({
          title: 'حذف بازیکن',
          text: `تمام سوابق ${player.name} شامل حضور و غیاب، برنامه‌ها، گزارش‌ها و شهریه حذف می‌شود. این عملیات قابل بازگشت نیست.`,
          okText: 'حذف کامل',
          danger: true,
        });
        if (!ok) return;
        S.removePlayer(player.id);
        toast('بازیکن و تمام سوابق او حذف شد', 'info');
        api.close();
        if (refresh) refresh();
      };
    },
  });
  return m;
}

function openPlayerForm(player, done) {
  const isEdit = !!player;
  const p = player || {};
  let photoData = p.photo || '';
  const body = `
    <div class="form-section">
      <h4>${icon('camera', 15)} عکس بازیکن</h4>
      <div class="photo-pick" data-photo-pick>
        <span class="photo-pick-preview" data-photo-preview>${photoData ? `<img src="${esc(photoData)}" alt="عکس بازیکن" />` : icon('user', 28)}</span>
        <div class="photo-pick-actions">
          <button type="button" class="btn btn-outline btn-sm" data-photo-choose>${icon('upload', 15)} انتخاب عکس</button>
          <button type="button" class="btn btn-ghost btn-sm" data-photo-clear>${icon('trash', 15)} حذف عکس</button>
          <small class="hint">عکس مربع یا پرتره بازیکن را انتخاب کنید؛ به‌صورت خودکار فشرده و ذخیره می‌شود.</small>
        </div>
      </div>
    </div>
    <div class="form-section">
      <h4>${icon('idcard', 15)} مشخصات فردی بازیکن</h4>
      <div class="form-grid cols-2">
        ${formRow('نام و نام خانوادگی', textInput('name', p.name || '', { placeholder: 'مثال: آریا محمدی' }))}
        ${formRow('نام پدر', textInput('fatherName', p.fatherName || '', { placeholder: 'مثال: حسن' }))}
        ${formRow('کد ملی (۱۰ رقم)', textInput('nationalId', p.nationalId || '', { placeholder: '۰۰۱۲۳۴۵۶۷۸', attrs: 'inputmode="numeric" maxlength="10"' }))}
        ${formRow('تاریخ تولد', datePickerHTML('birthDate', p.birthDate || ''))}
        ${formRow('تاریخ ثبت‌نام در باشگاه', datePickerHTML('registerDate', p.registerDate || J.todayStr()))}
        ${formRow('تاریخ ثبت بیمه ورزشی', datePickerHTML('insuranceDate', p.insuranceDate || ''))}
        ${formRow('تلفن همراه', textInput('phone', p.phone || '', { placeholder: '۰۹۱۲۳۴۵۶۷۸۹', attrs: 'inputmode="numeric"' }))}
        ${formRow('پست بازی', selectInput('position', optionList(['دروازه‌بان', 'مدافع', 'هافبک', 'مهاجم', 'فوروارد'], p.position || 'هافبک')))}
        ${formRow('مبلغ شهریه ماهانه (ریال)', textInput('monthlyFee', p.monthlyFee || S.settings().monthlyFee, { type: 'number' }))}
        <div class="field span-2">
          <label>آدرس منزل</label>
          ${textArea('address', p.address || '', { rows: 2, placeholder: 'شهر، خیابان، پلاک' })}
        </div>
        ${isEdit ? formRow('رمز عبور اختصاصی', textInput('password', p.password || '')) : ''}
        <div class="field span-2">
          <label>یادداشت مربی (اختیاری)</label>
          ${textArea('note', p.note || '', { rows: 2 })}
        </div>
      </div>
    </div>`;

  openModal({
    title: isEdit ? 'ویرایش اطلاعات بازیکن' : 'ثبت‌نام بازیکن جدید',
    subtitle: isEdit ? p.name : 'اطلاعات فردی را کامل وارد کنید؛ بازیکن به تمام لیست‌های باشگاه اضافه می‌شود',
    wide: true,
    body,
    footer: `<button class="btn btn-ghost" data-close>انصراف</button>
             <button class="btn btn-primary" data-save>${icon('check', 17)} ${isEdit ? 'ذخیره تغییرات' : 'ثبت‌نام بازیکن'}</button>`,
    onMount(api) {
      bindDatePickers(api.root);
      const prev = api.root.querySelector('[data-photo-preview]');
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.hidden = true;
      api.root.appendChild(fileInput);
      fileInput.onchange = async () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        if (!file) return;
        try {
          photoData = await resizeImage(file, 360, 0.82);
          prev.innerHTML = `<img src="${esc(photoData)}" alt="عکس بازیکن" />`;
          toast('عکس بازیکن آماده شد', 'success');
        } catch (e) {
          toast(e.message || 'بارگذاری عکس ناموفق بود', 'error');
        }
      };
      api.root.querySelector('[data-photo-choose]').onclick = () => fileInput.click();
      api.root.querySelector('[data-photo-clear]').onclick = () => {
        photoData = '';
        prev.innerHTML = icon('user', 28);
      };
      api.root.querySelector('[data-save]').onclick = () => {
        const d = readForm(api.root);
        if (!d.name || d.name.length < 3) return toast('نام و نام خانوادگی را کامل وارد کنید', 'error');
        const nid = J.toEn(d.nationalId || '').replace(/\D/g, '');
        if (nid.length !== 10) return toast('کد ملی باید ۱۰ رقم باشد', 'error');
        const dup = S.findPlayerByNationalId(nid);
        if (dup && (!isEdit || dup.id !== p.id)) return toast('بازیکنی با این کد ملی قبلاً ثبت شده است', 'error');
        if (d.birthDate && !J.valid(d.birthDate)) return toast('تاریخ تولد نامعتبر است', 'error');
        if (d.registerDate && !J.valid(d.registerDate)) return toast('تاریخ ثبت‌نام نامعتبر است', 'error');
        if (d.insuranceDate && !J.valid(d.insuranceDate)) return toast('تاریخ بیمه ورزشی نامعتبر است', 'error');

        if (isEdit) {
          S.updatePlayer(p.id, {
            name: d.name,
            fatherName: d.fatherName,
            nationalId: nid,
            birthDate: d.birthDate,
            registerDate: d.registerDate,
            insuranceDate: d.insuranceDate,
            phone: d.phone,
            position: d.position,
            monthlyFee: Number(d.monthlyFee) || S.settings().monthlyFee,
            address: d.address,
            password: d.password || p.password,
            note: d.note,
            photo: photoData,
            photo: photoData,
          });
          toast('اطلاعات بازیکن به‌روزرسانی شد', 'success');
          api.close();
          if (done) done();
        } else {
          const created = S.addPlayer({
            name: d.name,
            fatherName: d.fatherName,
            nationalId: nid,
            birthDate: d.birthDate,
            registerDate: d.registerDate,
            insuranceDate: d.insuranceDate,
            phone: d.phone,
            position: d.position,
            monthlyFee: Number(d.monthlyFee) || S.settings().monthlyFee,
            address: d.address,
            note: d.note,
            photo: photoData,
          });
          api.close();
          showRegisterSuccess(created, done);
        }
      };
    },
  });
}

function showRegisterSuccess(player, done) {
  const sections = ['حضور و غیاب', 'شهریه', 'برنامه روزانه', 'ثبت فعالیت روزانه', 'گزارش روزانه', 'برنامه سالانه', 'پروفایل بازیکن'];
  openModal({
    title: 'ثبت‌نام با موفقیت انجام شد',
    subtitle: `${player.name} به باشگاه اضافه شد`,
    body: `
      <div class="confirm-box">
        <span class="confirm-ic" style="background:rgba(0,226,154,.14);color:var(--emerald)">${icon('check', 28)}</span>
        <p>اطلاعات بازیکن در تمام بخش‌های باشگاه اضافه شد.</p>
      </div>
      <div class="chips">${sections.map((s) => `<span class="tag tag-emerald">${icon('check', 12)} ${s}</span>`).join('')}</div>
      <div class="card tight" style="text-align:center">
        <span style="color:var(--muted);font-size:12.6px">رمز عبور اختصاصی بازیکن (برای ورود به پنل بازیکن)</span>
        <div style="font-size:30px;font-weight:800;letter-spacing:6px;direction:ltr;margin:10px 0" class="grad-text">${esc(player.password)}</div>
        <span style="color:var(--muted);font-size:12.6px">کد ملی برای ورود: ${J.toFa(player.nationalId)}</span>
      </div>
      <div class="alert-box">${icon('info', 18)}<div>این رمز را به بازیکن یا والدین تحویل دهید. بازیکن با کد ملی و این رمز وارد پنل بازیکن می‌شود.</div></div>`,
    footer: `<button class="btn btn-ghost" data-copy-pass>${icon('clipboard', 16)} کپی رمز</button>
             <button class="btn btn-primary" data-close>تایید</button>`,
    onMount(api) {
      api.root.querySelector('[data-copy-pass]').onclick = () => {
        navigator.clipboard.writeText(player.password).then(() => toast('رمز عبور کپی شد'));
      };
      api.root.querySelector('[data-close]').onclick = () => { api.close(); if (done) done(); };
    },
  });
}

/* ═══════════════ ۹) ثبت‌نام بازیکن ═══════════════ */

async function renderRegister(host, ctx) {
  host.innerHTML = `
    <section class="split">
      <div class="card">
        ${sectionHead('ثبت نام بازیکن جدید', 'اطلاعات فردی را کامل وارد کنید', '', 'plus')}
        <div class="form-grid cols-2" style="margin-top:14px">
          ${formRow('تاریخ ثبت‌نام', datePickerHTML('registerDate', J.todayStr()))}
          ${formRow('نام و نام خانوادگی', textInput('name', '', { placeholder: 'مثال: آریا محمدی' }))}
          ${formRow('نام پدر', textInput('fatherName', '', { placeholder: 'مثال: حسن' }))}
          ${formRow('کد ملی (۱۰ رقم)', textInput('nationalId', '', { placeholder: '۰۰۱۲۳۴۵۶۷۸', attrs: 'inputmode="numeric" maxlength="10"' }))}
          ${formRow('تاریخ تولد', datePickerHTML('birthDate', ''))}
          ${formRow('تاریخ ثبت بیمه ورزشی', datePickerHTML('insuranceDate', ''))}
          ${formRow('تلفن همراه والدین', textInput('phone', '', { placeholder: '۰۹۱۲۳۴۵۶۷۸۹', attrs: 'inputmode="numeric"' }))}
          ${formRow('پست بازی', selectInput('position', optionList(['دروازه‌بان', 'مدافع', 'هافبک', 'مهاجم', 'فوروارد'], 'هافبک')))}
          ${formRow('مبلغ شهریه ماهانه (ریال)', textInput('monthlyFee', S.settings().monthlyFee, { type: 'number' }))}
          <div class="field span-2">
            <label>آدرس منزل</label>
            ${textArea('address', '', { rows: 2, placeholder: 'شهر، خیابان، پلاک، کد پستی' })}
          </div>
          <div class="field span-2">
            <label>یادداشت (اختیاری)</label>
            ${textArea('note', '', { rows: 2, placeholder: 'سابقه بازی، وضعیت پزشکی و ...' })}
          </div>
        </div>
        <div class="sec-r" style="margin-top:16px">
          <button class="btn btn-primary btn-xl" data-register>${icon('check', 18)} ثبت‌نام و افزودن به لیست‌ها</button>
          <button class="btn btn-ghost" data-clear>${icon('refresh', 16)} پاک کردن فرم</button>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          ${sectionHead('پس از ثبت‌نام چه اتفاقی می‌افتد؟', 'بازیکن به صورت خودکار به تمام بخش‌های باشگاه اضافه می‌شود', '', 'sparkles')}
          <div class="stack" style="margin-top:12px">
            ${[['check', 'حضور و غیاب', 'نام بازیکن در فهرست جلسات تمرین قرار می‌گیرد'],
    ['wallet', 'شهریه', 'پرونده شهریه از ماه ثبت‌نام ایجاد می‌شود'],
    ['calendar', 'برنامه روزانه', 'امکان ثبت تمرین روزانه با فایل word / pptx / mkv'],
    ['dumbbell', 'ثبت فعالیت روزانه', 'ثبت فعالیت بدنی و مدت تمرین بازیکن'],
    ['clipboard', 'گزارش روزانه', 'یادداشت مربی و تحلیل نرم‌افزاری'],
    ['grid', 'برنامه سالانه', 'تقویم تمرین سالانه با مجوز مشاهده'],
    ['idcard', 'پروفایل بازیکن', 'مشخصات فردی قابل ویرایش توسط مدیر']]
      .map(([ic, t, d]) => `<div class="mini-line" style="align-items:flex-start">
              <span class="sec-ic" style="width:34px;height:34px;border-radius:11px">${icon(ic, 15)}</span>
              <div><b style="color:var(--text);font-size:13.4px">${t}</b><br><span style="color:var(--muted-2);font-size:11.8px">${d}</span></div>
            </div>`).join('')}
          </div>
        </div>
        <div class="card">
          ${sectionHead('رمز عبور اختصاصی', 'برای هر بازیکن رمز یکتا ساخته می‌شود', '', 'key')}
          <p style="color:var(--muted);font-size:12.8px;margin-top:10px">پس از ثبت‌نام، رمز عبور اختصاصی بازیکن به شما نمایش داده می‌شود و با کد ملی قابل استفاده است. بازیکن بدون رمز صحیح نمی‌تواند وارد پنل شود.</p>
        </div>
        <div class="card">
          ${sectionHead('آخرین ثبت‌نام‌ها', 'بازیکنان تازه اضافه‌شده', '', 'users')}
          <div class="stack" style="margin-top:12px">
            ${S.players().slice(-5).reverse().map((p) => `<div class="mini-line">${avatarHTML(p.name, 30)}<b>${esc(p.name)}</b><span style="margin-right:auto;color:var(--muted-2);font-size:11.6px">${J.toFa(p.registerDate)}</span></div>`).join('') || '<p style="color:var(--muted)">موردی ثبت نشده است.</p>'}
          </div>
        </div>
      </div>
    </section>`;

  bindDatePickers(host);

  host.querySelector('[data-clear]').onclick = () => ctx.refresh();
  host.querySelector('[data-register]').onclick = () => {
    const d = readForm(host);
    if (!d.name || d.name.length < 3) return toast('نام و نام خانوادگی را کامل وارد کنید', 'error');
    const nid = J.toEn(d.nationalId || '').replace(/\D/g, '');
    if (nid.length !== 10) return toast('کد ملی باید ۱۰ رقم باشد', 'error');
    if (S.findPlayerByNationalId(nid)) return toast('بازیکنی با این کد ملی قبلاً ثبت شده است', 'error');
    if (!J.valid(d.registerDate)) return toast('تاریخ ثبت‌نام نامعتبر است', 'error');
    if (d.birthDate && !J.valid(d.birthDate)) return toast('تاریخ تولد نامعتبر است', 'error');
    if (d.insuranceDate && !J.valid(d.insuranceDate)) return toast('تاریخ بیمه ورزشی نامعتبر است', 'error');

    const created = S.addPlayer({
      name: d.name,
      fatherName: d.fatherName,
      nationalId: nid,
      birthDate: d.birthDate,
      registerDate: d.registerDate,
      insuranceDate: d.insuranceDate,
      phone: d.phone,
      position: d.position,
      monthlyFee: Number(d.monthlyFee) || S.settings().monthlyFee,
      address: d.address,
      note: d.note,
    });

    S.sendMessage({
      playerId: created.id,
      audience: 'player',
      kind: 'info',
      title: 'خوش آمدید به باشگاه آرنا',
      body: `${created.name} عزیز، ثبت‌نام شما در باشگاه با موفقیت انجام شد. از این پس برنامه تمرینی، گزارش‌ها و وضعیت شهریه شما در این پنل قابل مشاهده است.`,
    });
    S.save();

    toast('بازیکن ثبت‌نام شد و به تمام لیست‌ها اضافه شد', 'success', 'ثبت‌نام موفق');
    showRegisterSuccess(created, () => { ctx.refresh(); ctx.repaint(); });
  };
}

