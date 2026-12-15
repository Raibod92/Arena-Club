/**
 * پنل بازیکن — خانه، برنامه روزانه، گزارش روزانه، برنامه سالانه،
 * شهریه، پروفایل و پیام‌ها
 */

import * as J from './jalali.js';
import * as S from './store.js';
import * as UI from './ui.js';
import { saveFile, deleteFile, getFilesMeta, getFileURL } from './db.js';

const {
  esc, icon, hydrateIcons, toast, openModal, badge, avatarHTML,
  sectionHead, statCard, progressBar, emptyState,
  formRow, textArea, readForm,
  fileRowHTML, bindFileButtons, uploadBoxHTML, paintUploadList,
  radarChart, lineChart, donut, money, previewFileById,
} = UI;

export const NAV = [
  { id: 'home', label: 'خانه', short: 'خانه', icon: 'home', sub: 'نمای کلی حساب کاربری بازیکن' },
  { id: 'daily', label: 'برنامه روزانه', short: 'روزانه', icon: 'calendar', sub: 'تمرین‌های روزانه اختصاصی شما همراه با فایل تمرین' },
  { id: 'report', label: 'گزارش روزانه', short: 'گزارش', icon: 'clipboard', sub: 'یادداشت مربی و تحلیل نرم‌افزاری عملکرد شما' },
  { id: 'annual', label: 'برنامه سالانه', short: 'سالانه', icon: 'grid', sub: 'تقویم سالانه تمرین‌های مجاز شما' },
  { id: 'tuition', label: 'شهریه', short: 'شهریه', icon: 'wallet', sub: 'وضعیت پرداخت شهریه و ارسال رسید واریز' },
  { id: 'profile', label: 'پروفایل من', short: 'پروفایل', icon: 'idcard', sub: 'مشخصات فردی و اطلاعات حساب کاربری' },
  {
    id: 'messages',
    label: 'پیام‌ها',
    short: 'پیام‌ها',
    icon: 'bell',
    sub: 'اعلان‌ها و پیام‌های دریافتی از باشگاه',
    badge: () => (S.session && S.session.playerId ? S.unreadCount(S.session.playerId) : 0),
  },
];

export const MOBILE = ['home', 'daily', 'report', 'annual'];

/* ═══════════════ ابزارهای مشترک ═══════════════ */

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
  ], { size: 128, thickness: 12, center: `<b>${J.toFa(score)}</b><span>از ۱۰۰</span>` });
}

function tuiMeta(color) {
  return {
    green: { label: 'شهریه تسویه شده', tone: 'emerald', ico: 'shieldCheck', text: 'وضعیت شهریه شما سبز است. با تشکر از پرداخت به‌موقع شما.' },
    gold: { label: 'در انتظار تایید / بدهی جاری', tone: 'gold', ico: 'clock', text: 'رسید شما در انتظار تایید مدیر است یا شهریه ماه جاری پرداخت نشده است.' },
    red: { label: 'بدهی بیش از دو ماه', tone: 'red', ico: 'lock', text: 'حساب شما به دلیل بدهی شهریه غیرفعال شده است. برای فعال‌سازی با مدیر باشگاه هماهنگ کنید.' },
    gray: { label: 'بدون سابقه پرداخت', tone: 'sky', ico: 'wallet', text: 'پرونده شهریه شما از ماه ثبت‌نام ایجاد شده است.' },
  }[color] || { label: 'وضعیت شهریه', tone: 'sky', ico: 'wallet', text: '' };
}

function monthStatTag(stat) {
  if (stat === 'paid') return badge('تسویه شده', 'emerald', 'check');
  if (stat === 'pending') return badge('در انتظار تایید', 'gold', 'clock');
  return badge('پرداخت نشده', 'red', 'close');
}

/** بارگذاری فایل تک‌گانه برای رسید شهریه */
function setupReceiptUpload(scope) {
  const box = scope.querySelector('[data-upload="receipt"]');
  const files = [];
  const paint = () => paintUploadList(scope, 'receipt', files, { removable: true });
  const add = async (list) => {
    const arr = Array.from(list || []);
    if (!arr.length) return;
    while (files.length) {
      await deleteFile(files.pop().id);
    }
    const meta = await saveFile(arr[0]);
    files.push(meta);
    paint();
    toast('تصویر رسید بارگذاری شد', 'success');
  };
  box.onclick = async (e) => {
    const del = e.target.closest('[data-file-del]');
    if (del) {
      e.stopPropagation();
      await deleteFile(del.getAttribute('data-file-del'));
      files.length = 0;
      paint();
      return;
    }
    if (e.target.closest('.file-row')) return;
    const input = document.getElementById('hiddenFileInput');
    input.value = '';
    input.accept = 'image/*';
    input.multiple = false;
    input.onchange = () => add(input.files);
    input.click();
  };
  box.ondragover = (e) => { e.preventDefault(); box.classList.add('drag'); };
  box.ondragleave = () => box.classList.remove('drag');
  box.ondrop = (e) => { e.preventDefault(); box.classList.remove('drag'); add(e.dataTransfer.files); };
  bindFileButtons(box);
  return { first: () => (files[0] ? files[0].id : null), metas: () => files };
}

/* ═══════════════ مسیریاب بخش‌ها ═══════════════ */

export async function render(id, host, ctx) {
  if (!ctx.player) {
    host.innerHTML = `<div class="card">${emptyState('lock', 'دسترسی ممکن نیست', 'حساب بازیکن یافت نشد. لطفاً دوباره وارد شوید.')}</div>`;
    return;
  }
  switch (id) {
    case 'home': return renderHome(host, ctx);
    case 'daily': return renderDaily(host, ctx);
    case 'report': return renderReport(host, ctx);
    case 'annual': return renderAnnual(host, ctx);
    case 'tuition': return renderTuition(host, ctx);
    case 'profile': return renderProfile(host, ctx);
    case 'messages': return renderMessages(host, ctx);
    default: return renderHome(host, ctx);
  }
}

/* ═══════════════ ۱) خانه ═══════════════ */

async function renderHome(host, ctx) {
  const me = ctx.player;
  const att = S.attendanceSummary(me.id);
  const lastAn = S.lastAnalysis(me.id);
  const score = lastAn ? S.overallScore(lastAn.metrics) : 0;
  const st = S.tuitionStatus(me.id);
  const plans = S.dailyPlans(me.id);
  const reports = S.reports({ playerId: me.id });
  const msgs = S.messages({ playerId: me.id }).slice(0, 5);
  const meta = tuiMeta(st.color);
  const today = J.todayStr();
  const upcoming = plans
    .filter((p) => J.diffDays(today, p.date) >= 0)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(0, 4);

  host.innerHTML = `
    <section class="hero">
      <h2>سلام ${esc(me.name)} 👋 <span class="grad-text">به پنل بازیکن خوش آمدی</span></h2>
      <p>امروز ${esc(J.longDate(today))}. برنامه تمرینی، گزارش عملکرد مربی، نتیجه تحلیل نرم‌افزاری و وضعیت شهریه شما
      در این پنل خلاصه شده است. ساعات تمرین طبق روال ساعت ${J.toFa(S.settings().sessionTime)} در ${esc(S.settings().address)} برگزار می‌شود.</p>
      <div class="hero-badges">
        ${badge(`${esc(me.position || 'بازیکن')}`, 'sky', 'football')}
        ${badge(`حضور کل: ${J.toFa(att.percent)}٪`, att.percent >= 70 ? 'emerald' : 'gold', 'check')}
        ${badge(`${J.toFa(plans.length)} برنامه تمرینی`, 'violet', 'calendar')}
        ${badge(meta.label, meta.tone, meta.ico)}
      </div>
      <div class="hero-actions">
        <button class="btn btn-primary btn-xl" data-go="daily">${icon('calendar', 19)} مشاهده برنامه امروز</button>
        <button class="btn btn-ghost btn-xl" data-go="report">${icon('clipboard', 19)} گزارش عملکرد من</button>
        <button class="btn btn-ghost btn-xl" data-go="tuition">${icon('wallet', 19)} وضعیت شهریه</button>
        <button class="btn btn-ghost btn-xl" data-go="annual">${icon('grid', 19)} تقویم سالانه</button>
      </div>
    </section>

    <section class="grid g-4">
      ${statCard({ label: 'درصد حضور من', value: `${J.toFa(att.percent)}٪`, sub: `${J.toFa(att.present)} حاضر • ${J.toFa(att.absent)} غایب`, ico: 'check', tone: att.percent >= 70 ? 'emerald' : 'gold' })}
      ${statCard({ label: 'امتیاز تحلیل عملکرد', value: `${J.toFa(score)}`, sub: lastAn ? `آخرین تحلیل: ${J.toFa(lastAn.date)}` : 'تحلیلی ثبت نشده', ico: 'chart', tone: score >= 75 ? 'emerald' : score >= 50 ? 'gold' : 'red' })}
      ${statCard({ label: 'برنامه‌های تمرینی', value: J.toFa(plans.length), sub: `${J.toFa(upcoming.length)} برنامه پیش‌رو`, ico: 'calendar', tone: 'sky' })}
      ${statCard({ label: 'وضعیت شهریه', value: meta.label, sub: st.totalDebt ? `مانده بدهی: ${money(st.totalDebt)} ریال` : 'بدون بدهی', ico: meta.ico, tone: meta.tone })}
    </section>

    ${st.color === 'red' ? `<div class="alert-box red">${icon('lock', 20)}<div><b>حساب کاربری شما غیرفعال است.</b> ${esc(meta.text)}</div></div>`
    : st.color === 'gold' ? `<div class="alert-box">${icon('alert', 20)}<div><b>یادآوری شهریه:</b> لطفاً شهریه ماه جاری را پرداخت و رسید آن را در بخش «شهریه» ارسال کنید تا از غیرفعال شدن حساب جلوگیری شود.</div></div>` : ''}

    <section class="split">
      <div class="stack">
        <div class="card">
          ${sectionHead('برنامه‌های تمرینی پیش‌رو', 'تمرین‌های روزانه‌ای که مربی برای شما در نظر گرفته است', `<button class="btn btn-ghost btn-sm" data-go="daily">${icon('calendar', 15)} همه برنامه‌ها</button>`, 'calendar')}
          <div class="timeline" style="margin-top:14px">
            ${upcoming.length ? upcoming.map((pl) => {
    const days = J.diffDays(today, pl.date);
    const when = days === 0 ? 'امروز' : days === 1 ? 'فردا' : `${J.toFa(days)} روز دیگر`;
    return `<div class="tl-item">
              <b>${esc(pl.title)}</b>
              <small>${J.longDate(pl.date)} • ${when}${pl.exercises && pl.exercises.length ? ` • ${J.toFa(pl.exercises.length)} سرفصل` : ''}</small>
            </div>`;
  }).join('') : '<p style="color:var(--muted)">برنامه تمرینی پیش‌رویی ثبت نشده است.</p>'}
          </div>
        </div>

        <div class="card">
          ${sectionHead('آخرین تحلیل عملکرد من', 'نتیجه اندازه‌گیری نرم‌افزار تحلیل و امتیاز کلی', `<button class="btn btn-ghost btn-sm" data-go="report">${icon('chart', 15)} همه گزارش‌ها</button>`, 'target')}
          ${lastAn ? `<div class="split" style="margin-top:12px">
            <div>${radarFromMetrics(lastAn.metrics)}</div>
            <div class="legend">
              <div class="legend-row">${icon('star', 15)}<span>امتیاز کل تحلیل</span><b>${J.toFa(score)}/۱۰۰</b></div>
              <div class="legend-row">${icon('clock', 15)}<span>تاریخ اندازه‌گیری</span><b>${J.toFa(lastAn.date)}</b></div>
              ${S.ANALYSIS_METRICS.filter((m) => lastAn.metrics[m.key] !== undefined).slice(0, 5).map((m) => `<div class="legend-row">${icon(m.icon, 15)}<span>${esc(m.label)}</span><b>${J.toFa(lastAn.metrics[m.key])}</b></div>`).join('')}
            </div>
          </div>` : emptyState('chart', 'هنوز تحلیلی ثبت نشده', 'پس از اندازه‌گیری عملکرد شما توسط باشگاه، نتیجه در این بخش نمایش داده می‌شود.')}
        </div>
      </div>

      <div class="stack">
        <div class="card">
          ${sectionHead('وضعیت حضور من', 'نسبت حاضر و غایب در جلسات ثبت‌شده', '', 'check')}
          ${att.total ? `<div style="display:grid;place-items:center;margin:14px 0">
            ${donut([
    { value: att.present, color: '#00e29a' },
    { value: att.absent, color: '#ff5a6e' },
  ], { size: 150, thickness: 17, center: `<b>${J.toFa(att.percent)}٪</b><span>حضور</span>` })}
          </div>
          <div class="legend">
            <div class="legend-row"><i style="background:#00e29a"></i> حاضر <b>${J.toFa(att.present)}</b></div>
            <div class="legend-row"><i style="background:#ff5a6e"></i> غایب <b>${J.toFa(att.absent)}</b></div>
            <div class="legend-row"><i style="background:rgba(255,255,255,.2)"></i> کل جلسات <b>${J.toFa(att.total)}</b></div>
          </div>` : emptyState('calendar', 'جلسه‌ای ثبت نشده', 'پس از ثبت اولین جلسه تمرین، نمودار حضور شما نمایش داده می‌شود.')}
        </div>

        <div class="card">
          ${sectionHead('آخرین پیام‌ها', 'اعلان‌ها و پیام‌های دریافتی از باشگاه', `<button class="btn btn-ghost btn-sm" data-go="messages">${icon('bell', 15)} همه پیام‌ها</button>`, 'send')}
          <div class="stack gap-sm" style="margin-top:12px">
            ${msgs.length ? msgs.map((m) => `<div class="msg ${m.read ? '' : 'unread'}">
              <div class="msg-head">${icon('info', 15)}<b>${esc(m.title)}</b><small>${J.toFa(m.date)}</small></div>
              <p>${esc(m.body)}</p>
            </div>`).join('') : '<p style="color:var(--muted)">پیام جدیدی ندارید.</p>'}
          </div>
        </div>

        <div class="card">
          ${sectionHead('خلاصه فعالیت من', 'شاخص‌های کلی حساب شما', '', 'sparkles')}
          <div class="stack" style="margin-top:12px">
            <div class="mini-line">${icon('calendar', 16)} روز ثبت‌نام <b style="margin-right:auto">${J.toFa(me.registerDate)}</b></div>
            <div class="mini-line">${icon('clipboard', 16)} گزارش‌های دریافتی <b style="margin-right:auto">${J.toFa(reports.length)}</b></div>
            <div class="mini-line">${icon('wallet', 16)} ماه‌های تسویه‌شده <b style="margin-right:auto">${J.toFa(st.paid.length)}</b></div>
            <div class="mini-line">${icon('grid', 16)} ماه‌های باقی‌مانده بدهی <b style="margin-right:auto">${J.toFa(st.overdue.length)}</b></div>
          </div>
        </div>
      </div>
    </section>`;

  hydrateIcons(host);
}

/* ═══════════════ ۲) برنامه روزانه ═══════════════ */

async function renderDaily(host, ctx) {
  const me = ctx.player;
  const plans = S.dailyPlans(me.id);
  const today = J.todayStr();

  host.innerHTML = `
    <div class="card">
      ${sectionHead('برنامه‌های تمرینی من', `${J.toFa(plans.length)} برنامه روزانه ثبت‌شده توسط مربی`, '', 'calendar')}
      <div class="alert-box" style="margin-top:14px">${icon('info', 18)}<div>برای هر برنامه، فایل تمرین (ورد، پاورپوینت، ویدیو mkv یا PDF) در اختیار شما قرار می‌گیرد. با کلیک روی فایل می‌توانید آن را مشاهده یا دانلود کنید.</div></div>
    </div>
    <div class="stack" id="plPlans"></div>`;

  const wrap = host.querySelector('#plPlans');
  if (!plans.length) {
    wrap.innerHTML = `<div class="card">${emptyState('calendar', 'برنامه‌ای ثبت نشده', 'مربی هنوز برنامه تمرینی روزانه‌ای برای شما ثبت نکرده است.')}</div>`;
    return;
  }

  wrap.innerHTML = plans.map((pl) => {
    const days = J.diffDays(today, pl.date);
    const when = days === 0 ? 'امروز' : days > 0 ? `${J.toFa(days)} روز پیش‌رو` : `${J.toFa(Math.abs(days))} روز پیش`;
    return `<div class="card">
      <div class="sec-head">
        <div class="sec-t">
          <span class="sec-ic">${icon('calendar', 18)}</span>
          <div>
            <h3>${esc(pl.title)}</h3>
            <p>${esc(J.longDate(pl.date))} • ${when}</p>
          </div>
        </div>
        <div class="sec-r">
          ${pl.sent ? badge('ارسال‌شده به شما', 'emerald', 'send') : badge('در انتظار ارسال', 'gold', 'clock')}
          ${pl.files && pl.files.length ? badge(`${J.toFa(pl.files.length)} فایل`, 'sky', 'file') : badge('بدون فایل', 'muted', 'file')}
        </div>
      </div>
      ${pl.desc ? `<p style="color:#c6d2e8;margin-top:12px;font-size:13.2px">${esc(pl.desc)}</p>` : ''}
      <div class="split" style="margin-top:14px">
        <div>
          <h4 style="font-size:13px;color:var(--muted);margin-bottom:9px">${icon('dumbbell', 15)} سرفصل تمرین‌ها</h4>
          ${pl.exercises && pl.exercises.length ? `<div class="stack gap-sm">${pl.exercises.map((e, i) => `<div class="mini-line"><span class="tag tag-sky">${J.toFa(i + 1)}</span>${esc(e)}</div>`).join('')}</div>` : '<p style="color:var(--muted-2);font-size:12.6px">سرفصلی ثبت نشده است.</p>'}
        </div>
        <div>
          <h4 style="font-size:13px;color:var(--muted);margin-bottom:9px">${icon('file', 15)} فایل‌های تمرین</h4>
          <div class="stack gap-sm" data-files="${esc(pl.id)}"></div>
        </div>
      </div>
    </div>`;
  }).join('');

  wrap.querySelectorAll('[data-files]').forEach(async (box) => {
    const pl = plans.find((x) => x.id === box.getAttribute('data-files'));
    const metas = pl ? await getFilesMeta(pl.files) : [];
    box.innerHTML = metas.length ? metas.map((m) => fileRowHTML(m)).join('') : '<p style="color:var(--muted-2);font-size:12.6px">فایلی برای این برنامه پیوست نشده است.</p>';
    bindFileButtons(box);
    hydrateIcons(box);
  });

  hydrateIcons(wrap);
}

/* ═══════════════ ۳) گزارش روزانه ═══════════════ */

async function renderReport(host, ctx) {
  const me = ctx.player;
  let tab = 'manager';

  host.innerHTML = `
    <div class="card">
      ${sectionHead('گزارش روزانه من', 'یادداشت مربی و تحلیل نرم‌افزاری عملکرد شما', `
        <div class="tabs">
          <button class="tab active" data-tab="manager">${icon('user', 15)} یادداشت مربی</button>
          <button class="tab" data-tab="analysis">${icon('chart', 15)} تحلیل نرم‌افزاری</button>
          <button class="tab" data-tab="trend">${icon('bolt', 15)} روند پیشرفت</button>
        </div>`, 'clipboard')}
    </div>
    <div id="plRepBody"></div>`;

  host.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => {
      tab = b.getAttribute('data-tab');
      host.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
      paint();
    };
  });

  paint();

  function paint() {
    const body = host.querySelector('#plRepBody');
    if (tab === 'manager') paintManager(body);
    else if (tab === 'analysis') paintAnalysis(body);
    else paintTrend(body);
    hydrateIcons(body);
  }

  function paintManager(body) {
    const list = S.reports({ playerId: me.id, type: 'manager' });
    body.innerHTML = `
      <section class="card">
        ${sectionHead('یادداشت‌های تحلیلی مربی', `${J.toFa(list.length)} یادداشت از مربی باشگاه`, '', 'user')}
        <div class="stack" style="margin-top:14px">
          ${list.length ? list.map((r) => `<div class="card tight">
            <div class="sec-head">
              <div class="sec-t">
                <span class="sec-ic">${icon('user', 17)}</span>
                <div><h3 style="font-size:14.6px">${esc(r.title)}</h3><p>${esc(J.longDate(r.date))}</p></div>
              </div>
              <div class="sec-r">${badge(`نمره مربی: ${J.toFa(r.rating)}/۱۰`, 'gold', 'star')}</div>
            </div>
            ${r.text ? `<p style="color:#c6d2e8;margin-top:12px;font-size:13.4px;line-height:1.95">${esc(r.text)}</p>` : ''}
            <div class="stack gap-sm" style="margin-top:12px" data-rep-files="${esc(r.id)}"></div>
          </div>`).join('') : emptyState('clipboard', 'یادداشتی ثبت نشده', 'مربی هنوز یادداشت تحلیلی برای شما ثبت نکرده است.')}
        </div>
      </section>`;
    loadFiles(body, list, 'data-rep-files');
  }

  function paintAnalysis(body) {
    const list = S.reports({ playerId: me.id, type: 'analysis' });
    body.innerHTML = `
      <section class="stack">
        ${list.length ? list.map((r) => {
    const score = S.overallScore(r.metrics);
    return `<div class="card">
            <div class="sec-head">
              <div class="sec-t">
                <span class="sec-ic">${icon('chart', 18)}</span>
                <div><h3>${esc(r.title)}</h3><p>${esc(J.longDate(r.date))}${r.source ? ` • ${esc(r.source)}` : ''}</p></div>
              </div>
              <div class="sec-r">${badge(`امتیاز کل: ${J.toFa(score)}/۱۰۰`, score >= 75 ? 'emerald' : score >= 50 ? 'gold' : 'red', 'star')}</div>
            </div>
            <div class="split" style="margin-top:12px">
              <div>${radarFromMetrics(r.metrics)}</div>
              <div class="legend">
                ${S.ANALYSIS_METRICS.filter((m) => r.metrics[m.key] !== undefined).map((m) => `<div class="legend-row">${icon(m.icon, 15)}<span>${esc(m.label)}</span><b>${J.toFa(r.metrics[m.key])}</b></div>`).join('')}
              </div>
            </div>
            ${r.text ? `<p style="color:#c6d2e8;margin-top:12px;font-size:13.2px">${esc(r.text)}</p>` : ''}
            <div class="stack gap-sm" style="margin-top:12px" data-rep-files="${esc(r.id)}"></div>
          </div>`;
  }).join('') : emptyState('chart', 'تحلیلی ثبت نشده', 'پس از اندازه‌گیری عملکرد شما با نرم‌افزار تحلیل، نتیجه در این بخش نمایش داده می‌شود.')}
      </section>`;
    loadFiles(body, list, 'data-rep-files');
  }

  function paintTrend(body) {
    const an = S.reports({ playerId: me.id, type: 'analysis' }).slice().reverse();
    const values = an.map((r) => ({
      value: S.overallScore(r.metrics),
      label: J.toFa(r.date),
      short: J.toFa(J.parse(r.date).jd),
    }));
    const avg = values.length ? Math.round(values.reduce((s, v) => s + v.value, 0) / values.length) : 0;
    const best = values.length ? Math.max(...values.map((v) => v.value)) : 0;

    body.innerHTML = `
      <section class="card">
        ${sectionHead('روند امتیاز عملکرد من', 'تغییر امتیاز کل تحلیل نرم‌افزاری در طول زمان', '', 'bolt')}
        ${values.length >= 2 ? `<div style="margin-top:16px">${lineChart(values, { max: 100 })}</div>`
    : emptyState('chart', 'داده کافی برای نمودار وجود ندارد', 'برای نمایش روند، به حداقل دو تحلیل نرم‌افزاری نیاز است.')}
      </section>
      <section class="grid g-4">
        ${statCard({ label: 'تعداد تحلیل‌ها', value: J.toFa(values.length), sub: 'ثبت‌شده توسط باشگاه', ico: 'chart', tone: 'sky' })}
        ${statCard({ label: 'میانگین امتیاز', value: `${J.toFa(avg)}`, sub: 'از ۱۰۰', ico: 'star', tone: 'emerald' })}
        ${statCard({ label: 'بهترین امتیاز', value: `${J.toFa(best)}`, sub: 'بالاترین رکورد', ico: 'trophy', tone: 'gold' })}
        ${statCard({ label: 'آخرین امتیاز', value: `${J.toFa(values.length ? values[values.length - 1].value : 0)}`, sub: values.length ? J.toFa(an[an.length - 1].date) : '—', ico: 'clock', tone: 'violet' })}
      </section>`;
  }

  async function loadFiles(body, list, attr) {
    body.querySelectorAll(`[${attr}]`).forEach(async (box) => {
      const r = list.find((x) => x.id === box.getAttribute(attr));
      const metas = r ? await getFilesMeta(r.files) : [];
      if (!metas.length) return;
      box.innerHTML = `<h4 style="font-size:12.6px;color:var(--muted)">${icon('file', 14)} فایل‌های پیوست</h4>` + metas.map((m) => fileRowHTML(m)).join('');
      bindFileButtons(box);
      hydrateIcons(box);
    });
  }
}

/* ═══════════════ ۴) برنامه سالانه ═══════════════ */

async function renderAnnual(host, ctx) {
  const me = ctx.player;
  let year = J.today().jy;

  paint();

  function paint() {
    const sum = S.annualSummary(me.id);
    const visibleDays = S.annualDays(me.id).filter((d) => d.visible).length;
    host.innerHTML = `
      <div class="card">
        <div class="sec-head">
          <div class="sec-t">
            <span class="sec-ic">${icon('grid', 18)}</span>
            <div>
              <h3>تقویم سالانه تمرین من</h3>
              <p>${J.toFa(visibleDays)} روز برنامه در دسترس شما • روزهای بدون رنگ، برنامه‌ای برای مشاهده ندارند</p>
            </div>
          </div>
          <div class="sec-r">
            <div class="year-nav">
              <button class="icon-btn" data-year="-1">${icon('chevronRight', 17)}</button>
              <b>${J.toFa(year)}</b>
              <button class="icon-btn" data-year="1">${icon('chevronLeft', 17)}</button>
            </div>
          </div>
        </div>
        <div class="chips" style="margin-top:14px">
          <span class="tag tag-sky">${icon('grid', 13)} روز دارای برنامه</span>
          <span class="tag tag-emerald">${icon('check', 13)} امروز</span>
        </div>
      </div>

      <div class="card">
        <div class="cal-months">
          ${Array.from({ length: 12 }, (_, i) => monthBox(year, i + 1)).join('')}
        </div>
      </div>

      <div class="alert-box">${icon('info', 18)}<div>تنها روزهایی که مربی «مجوز مشاهده» برای شما فعال کرده است، در این تقویم قابل مشاهده و کلیک هستند. برای اطلاع از سایر روزها با مربی هماهنگ کنید.</div></div>`;

    host.querySelectorAll('[data-year]').forEach((b) => {
      b.onclick = () => { year += parseInt(b.getAttribute('data-year'), 10); paint(); };
    });
    host.querySelectorAll('[data-day]').forEach((c) => {
      c.onclick = () => openAnnualDay(me, c.getAttribute('data-day'));
    });
    hydrateIcons(host);
  }

  function monthBox(y, m) {
    const len = J.monthLength(y, m);
    const first = J.weekDay(y, m, 1);
    let cells = '';
    for (let i = 0; i < first; i += 1) cells += '<span class="cal-cell mute"></span>';
    let visible = 0;
    for (let d = 1; d <= len; d += 1) {
      const ds = J.fmt(y, m, d);
      const plan = S.annualPlan(me.id, ds);
      const canSee = plan && plan.visible;
      if (canSee) visible += 1;
      const cls = [
        'cal-cell',
        canSee ? 'clickable has' : '',
        ds === J.todayStr() ? 'today' : '',
      ].filter(Boolean).join(' ');
      cells += `<div class="${cls}" ${canSee ? `data-day="${ds}"` : ''} title="${canSee ? esc(plan.title) : ''}">
        <b>${J.toFa(d)}</b>${canSee ? '<span class="dot"></span>' : ''}
      </div>`;
    }
    return `<div class="month-box">
      <h5>${esc(J.J_MONTHS[m - 1])} <span>${J.toFa(visible)} روز برنامه</span></h5>
      <div class="cal-grid">
        ${J.J_WEEK_SHORT.map((w) => `<span class="cal-dow">${w}</span>`).join('')}
        ${cells}
      </div>
    </div>`;
  }
}

function openAnnualDay(player, date) {
  const plan = S.annualPlan(player.id, date);
  if (!plan || !plan.visible) return;
  const body = `
    <div class="info-grid">
      <div class="info-item"><span>تاریخ</span><b>${esc(J.longDate(date))}</b></div>
      <div class="info-item"><span>عنوان تمرین</span><b>${esc(plan.title)}</b></div>
    </div>
    ${plan.desc ? `<div class="info-item"><span>توضیحات مربی</span><b style="font-weight:500">${esc(plan.desc)}</b></div>` : ''}
    <div class="stack gap-sm" data-an-files></div>`;

  const m = openModal({
    title: `برنامه روز ${J.toFa(date.split('/')[2])} ${J.J_MONTHS[J.parse(date).jm - 1]}`,
    subtitle: 'برنامه تمرینی سالانه شما',
    wide: true,
    body,
    footer: `<button class="btn btn-primary" data-close>بستن</button>`,
    onMount(api) {
      const box = api.root.querySelector('[data-an-files]');
      getFilesMeta(plan.files).then((metas) => {
        box.innerHTML = metas.length
          ? `<h4 style="font-size:12.6px;color:var(--muted)">${icon('file', 14)} فایل‌های تمرین</h4>` + metas.map((x) => fileRowHTML(x)).join('')
          : '<div class="alert-box">' + icon('info', 16) + '<div>فایلی برای این روز پیوست نشده است.</div></div>';
        bindFileButtons(box);
        hydrateIcons(box);
      });
    },
  });
  return m;
}

/* ═══════════════ ۵) شهریه ═══════════════ */

async function renderTuition(host, ctx) {
  const me = ctx.player;
  paint();

  function paint() {
    const st = S.tuitionStatus(me.id);
    const meta = tuiMeta(st.color);
    const current = J.monthKey(J.todayStr());
    const months = st.months.slice().reverse();

    host.innerHTML = `
      <section class="grid g-4" id="tuiStats"></section>

      <div class="alert-box ${st.color === 'red' ? 'red' : st.color === 'green' ? 'green' : ''}">
        ${icon(meta.ico, 20)}
        <div><b>${esc(meta.label)}.</b> ${esc(meta.text)}</div>
      </div>

      <div class="card">
        ${sectionHead('وضعیت پرداخت ماهانه', 'برای هر ماه می‌توانید عکس رسید واریز را ارسال کنید تا مدیر آن را تایید کند', '', 'wallet')}
        <div class="stack g-auto" style="margin-top:16px">
          ${months.length ? months.map((mth) => {
      const rec = S.tuitionRecord(me.id, mth);
      const stat = rec ? rec.status : 'unpaid';
      const isCurrent = mth === current;
      const payAmount = (rec && rec.amount) || me.monthlyFee;
      return `<div class="card tight">
              <div class="sec-head">
                <div class="sec-t">
                  <span class="sec-ic" style="width:38px;height:38px;border-radius:12px">${icon('wallet', 16)}</span>
                  <div>
                    <h3 style="font-size:14.4px">${esc(J.monthLabel(mth))}</h3>
                    <p>${isCurrent ? 'ماه جاری' : 'ماه گذشته'} • مبلغ شهریه: ${money(me.monthlyFee)} ریال</p>
                  </div>
                </div>
                <div class="sec-r">${monthStatTag(stat)}</div>
              </div>
              ${stat === 'paid' ? `<div class="mini-line" style="margin-top:10px">${icon('check', 15)} مبلغ پرداخت‌شده: <b style="margin-right:6px">${money(payAmount)}</b> <span style="color:var(--muted-2)">ریال</span></div>` : ''}
              ${rec && rec.note ? `<div class="mini-line" style="margin-top:8px;color:#ffb3bd">${icon('info', 15)} ${esc(rec.note)}</div>` : ''}
              <div class="stack gap-sm" style="margin-top:12px" data-receipt-box="${esc(mth)}"></div>
              <div class="sec-r" style="margin-top:12px">
                ${stat !== 'paid' ? `<button class="btn btn-primary btn-sm" data-send-receipt="${esc(mth)}">${icon('upload', 15)} ${stat === 'pending' ? 'ارسال رسید جدید' : 'ارسال رسید واریز'}</button>` : badge('پرداخت تاییدشده', 'emerald', 'shieldCheck')}
              </div>
            </div>`;
    }).join('') : emptyState('wallet', 'سابقه‌ای وجود ندارد', 'پرونده شهریه شما از ماه ثبت‌نام ایجاد می‌شود.')}
        </div>
      </div>`;

    host.querySelector('#tuiStats').innerHTML = [
      statCard({ label: 'ماه‌های تسویه‌شده', value: J.toFa(st.paid.length), sub: `از ${J.toFa(st.months.length)} ماه`, ico: 'check', tone: 'emerald' }),
      statCard({ label: 'در انتظار تایید', value: J.toFa(st.pending.length), sub: 'رسید ارسال‌شده', ico: 'clock', tone: 'gold' }),
      statCard({ label: 'ماه‌های پرداخت‌نشده', value: J.toFa(st.overdue.length), sub: 'بدون واریز تاییدشده', ico: 'close', tone: st.overdue.length ? 'red' : 'sky' }),
      statCard({ label: 'مانده بدهی', value: money(st.totalDebt), sub: 'ریال', ico: 'wallet', tone: st.totalDebt ? 'red' : 'emerald' }),
    ].join('');

    // نمایش تصویر رسید هر ماه
    host.querySelectorAll('[data-receipt-box]').forEach(async (box) => {
      const mth = box.getAttribute('data-receipt-box');
      const rec = S.tuitionRecord(me.id, mth);
      if (rec && rec.receiptFile) {
        const url = await getFileURL(rec.receiptFile);
        box.innerHTML = url
          ? `<img src="${url}" style="max-height:150px;border-radius:12px;border:1px solid var(--line);cursor:zoom-in" data-zoom="${esc(rec.receiptFile)}" alt="رسید" />`
          : '<p style="color:var(--muted-2);font-size:12.4px">فایل رسید در دسترس نیست.</p>';
        const img = box.querySelector('[data-zoom]');
        if (img) img.onclick = () => previewFileById(rec.receiptFile, 'رسید واریز شهریه');
      }
    });

    host.querySelectorAll('[data-send-receipt]').forEach((b) => {
      b.onclick = () => openReceiptModal(me, b.getAttribute('data-send-receipt'), paint);
    });

    hydrateIcons(host);
  }
}

function openReceiptModal(player, month, done) {
  const rec = S.tuitionRecord(player, month);
  const body = `
    <div class="info-grid">
      <div class="info-item"><span>ماه شهریه</span><b>${esc(J.monthLabel(month))}</b></div>
      <div class="info-item"><span>مبلغ شهریه ماهانه</span><b>${money(player.monthlyFee)} ریال</b></div>
      <div class="info-item"><span>وضعیت فعلی</span><b>${rec ? (rec.status === 'pending' ? 'در انتظار تایید' : rec.status === 'paid' ? 'تاییدشده' : 'پرداخت نشده') : 'پرداخت نشده'}</b></div>
    </div>
    <div class="alert-box">${icon('info', 18)}<div>عکس رسید واریز (فیش بانکی یا تصویر کارت‌خوان) را بارگذاری کنید. پس از ارسال، مدیر باشگاه رسید را بررسی و مبلغ را تایید می‌کند و وضعیت شما سبز می‌شود.</div></div>
    ${uploadBoxHTML('receipt', { title: 'بارگذاری عکس رسید واریز', hint: 'تصویر رسید را انتخاب یا در این کادر رها کنید (فرمت تصویری)', accept: 'image/*', multiple: false })}
    <div class="form-grid">
      ${formRow('توضیحات (اختیاری)', textArea('note', rec && rec.note ? '' : '', { rows: 2, placeholder: 'مثال: واریز از حساب پدر، تاریخ و ساعت واریز...' }))}
    </div>`;

  openModal({
    title: 'ارسال رسید واریز شهریه',
    subtitle: `${J.monthLabel(month)} — ${player.name}`,
    wide: true,
    body,
    footer: `<button class="btn btn-ghost" data-close>انصراف</button>
             <button class="btn btn-primary" data-submit>${icon('send', 17)} ارسال رسید به مدیر</button>`,
    onMount(api) {
      const up = setupReceiptUpload(api.root);
      api.root.querySelector('[data-submit]').onclick = () => {
        const fileId = up.first();
        if (!fileId) return toast('ابتدا عکس رسید را بارگذاری کنید', 'error');
        const d = readForm(api.root);
        S.submitReceipt(player.id, month, fileId, d.note || '');
        toast('رسید واریز ارسال شد و در انتظار تایید مدیر است', 'success', 'ارسال موفق');
        api.close();
        done();
      };
    },
  });
}

/* ═══════════════ ۶) پروفایل ═══════════════ */

async function renderProfile(host, ctx) {
  const me = ctx.player;
  const att = S.attendanceSummary(me.id);
  const lastAn = S.lastAnalysis(me.id);
  const score = lastAn ? S.overallScore(lastAn.metrics) : 0;
  const st = S.tuitionStatus(me.id);
  const meta = tuiMeta(st.color);

  const info = [
    ['تاریخ ثبت‌نام', J.toFa(me.registerDate)],
    ['نام و نام خانوادگی', me.name],
    ['نام پدر', me.fatherName || '—'],
    ['کد ملی', J.toFa(me.nationalId)],
    ['تاریخ تولد', J.toFa(me.birthDate)],
    ['آدرس منزل', me.address || '—'],
    ['تاریخ ثبت بیمه ورزشی', J.toFa(me.insuranceDate)],
    ['پست بازی', me.position || '—'],
    ['تلفن همراه', J.toFa(me.phone || '—')],
    ['مبلغ شهریه ماهانه', `${money(me.monthlyFee)} ریال`],
    ['رمز عبور اختصاصی', J.toFa(me.password)],
    ['وضعیت حساب', me.active === false ? 'غیرفعال' : 'فعال'],
  ];

  host.innerHTML = `
    <div class="card">
      <div class="sec-head">
        <div class="sec-t">
          ${avatarHTML(me.name, 64, '', me.photo)}
          <div>
            <h3 style="font-size:18px">${esc(me.name)}</h3>
            <p>${esc(me.position || 'بازیکن')} • کد ملی ${J.toFa(me.nationalId)}</p>
          </div>
        </div>
        <div class="sec-r">
          ${badge(meta.label, meta.tone, meta.ico)}
          ${me.active === false ? badge('حساب غیرفعال', 'red', 'lock') : badge('حساب فعال', 'emerald', 'shieldCheck')}
        </div>
      </div>
    </div>

    <section class="grid g-3">
      <div class="card tight" style="text-align:center">${progressBar(att.percent, att.percent >= 70 ? 'emerald' : 'gold', 'درصد حضور')}<small style="color:var(--muted-2);display:block;margin-top:8px">${J.toFa(att.present)} حاضر • ${J.toFa(att.absent)} غایب</small></div>
      <div class="card tight" style="text-align:center"><b style="font-size:22px" class="grad-text">${J.toFa(score)}</b><div style="color:var(--muted);font-size:12px">امتیاز تحلیل از ۱۰۰</div></div>
      <div class="card tight" style="text-align:center"><b style="font-size:22px" class="grad-text">${J.toFa(S.dailyPlans(me.id).length)}</b><div style="color:var(--muted);font-size:12px">برنامه تمرینی</div></div>
    </section>

    <div class="card">
      ${sectionHead('مشخصات فردی من', 'این اطلاعات در زمان ثبت‌نام ثبت شده است', '', 'idcard')}
      <div class="info-grid" style="margin-top:14px">
        ${info.map(([k, v]) => `<div class="info-item"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}
      </div>
      <div class="alert-box" style="margin-top:16px">${icon('info', 18)}<div>ویرایش مشخصات فردی تنها توسط مدیر باشگاه امکان‌پذیر است. در صورت وجود اشتباه در اطلاعات، با مربی هماهنگ کنید.</div></div>
    </div>`;
}

/* ═══════════════ ۷) پیام‌ها ═══════════════ */

async function renderMessages(host, ctx) {
  const me = ctx.player;
  const list = S.messages({ playerId: me.id });
  const unread = list.filter((m) => !m.read);
  if (unread.length) {
    S.markRead(unread.map((m) => m.id));
    if (ctx.repaint) ctx.repaint();
  }

  host.innerHTML = `
    <div class="card">
      ${sectionHead('پیام‌های من', `${J.toFa(list.length)} پیام دریافتی از باشگاه`, '', 'bell')}
    </div>
    <div class="stack">
      ${list.length ? list.map((m) => `<div class="msg ${m.read ? '' : 'unread'}">
        <div class="msg-head">
          ${icon(m.kind === 'tuition' ? 'wallet' : m.kind === 'report' ? 'clipboard' : m.kind === 'plan' ? 'calendar' : m.kind === 'attendance' ? 'check' : 'info', 16)}
          <b>${esc(m.title)}</b>
          ${badge(m.audience === 'parent' ? 'برای والدین' : 'برای بازیکن', m.audience === 'parent' ? 'violet' : 'emerald')}
          <small>${J.toFa(m.date)} • ${J.toFa(m.time)}</small>
        </div>
        <p>${esc(m.body)}</p>
      </div>`).join('') : `<div class="card">${emptyState('bell', 'پیامی ندارید', 'اعلان‌های تمرین، گزارش و شهریه شما اینجا نمایش داده می‌شود.')}</div>`}
    </div>`;

  hydrateIcons(host);
}
