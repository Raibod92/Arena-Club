/**
 * نقطه ورود برنامه — احراز هویت دو نقشه، پوسته اپلیکیشن و مسیریابی
 */

import * as J from './jalali.js';
import * as S from './store.js';
import { hydrateIcons, toast, openDrawer, confirmBox, promptBox, esc, avatarHTML, qs, qsa, icon, badge, sectionHead, emptyState } from './ui.js';
import * as adminPanel from './admin.js';
import * as playerPanel from './player.js';
import * as fxModule from './fx.js';

const view = { role: null, page: null, playerId: null };
let clockTimer = null;
const THEME_KEY = 'arena_theme';

/* ═══════════════ مقداردهی اولیه ═══════════════ */

function boot() {
  S.load();
  applyTheme(getTheme());
  paintThemeBtn();
  hydrateIcons(document);
  fxModule.init();
  bindLogin();
  paintLoginStats();
  const saved = S.loadSession();
  if (saved && saved.role) {
    if (saved.role === 'manager') startApp({ role: 'manager' });
    else {
      const p = S.getPlayer(saved.playerId);
      if (p && p.active !== false) startApp({ role: 'player', playerId: p.id });
      else {
        S.setSession(null);
        showLogin();
      }
    }
  } else {
    showLogin();
  }
}

/* ═══════════════ صفحه ورود ═══════════════ */

function paintLoginStats() {
  const list = S.players();
  qs('#loginStatPlayers').textContent = J.toFa(list.length);
  qs('#loginStatSessions').textContent = J.toFa(S.attendanceSessions().length);
  qs('#loginStatReports').textContent = J.toFa(S.state.reports.filter((r) => r.type === 'analysis').length);
  const demo = list[0];
  if (demo) {
    qs('#demoPlayerNid').textContent = demo.nationalId;
    qs('#demoPlayerPass').textContent = demo.password;
  }
}

function bindLogin() {
  const sw = qs('#roleSwitch');
  const mgrForm = qs('#managerForm');
  const plForm = qs('#playerForm');
  const alertBox = qs('#loginAlert');

  qsa('.role-btn', sw).forEach((btn) => {
    btn.onclick = () => {
      const role = btn.getAttribute('data-role');
      qsa('.role-btn', sw).forEach((b) => b.classList.toggle('active', b === btn));
      sw.setAttribute('data-active', role);
      const isMgr = role === 'manager';
      mgrForm.classList.toggle('hidden', !isMgr);
      plForm.classList.toggle('hidden', isMgr);
      alertBox.classList.add('hidden');
    };
  });
  sw.setAttribute('data-active', 'manager');

  qsa('[data-toggle-pass]').forEach((b) => {
    b.onclick = () => {
      const input = qs('#' + b.getAttribute('data-toggle-pass'));
      input.type = input.type === 'password' ? 'text' : 'password';
      b.classList.toggle('active', input.type === 'text');
    };
  });

  qsa('[data-copy]').forEach((b) => {
    b.onclick = () => copyText(b.getAttribute('data-copy'), b);
  });
  qsa('[data-copy-target]').forEach((b) => {
    b.onclick = () => copyText(qs('#' + b.getAttribute('data-copy-target')).textContent, b);
  });

  mgrForm.onsubmit = (e) => {
    e.preventDefault();
    const res = S.loginManager(qs('#mgrUser').value, qs('#mgrPass').value);
    if (!res.ok) return failLogin(res.message);
    S.setSession(res.session, qs('#mgrRemember').checked);
    toast('خوش آمدید مدیر گرامی', 'success', 'ورود موفق');
    startApp(res.session);
  };

  plForm.onsubmit = (e) => {
    e.preventDefault();
    const res = S.loginPlayer(qs('#plNational').value, qs('#plPass').value);
    if (!res.ok) return failLogin(res.message);
    S.setSession(res.session, qs('#plRemember').checked);
    toast('به پنل بازیکن خوش آمدید', 'success', 'ورود موفق');
    startApp(res.session);
  };
}

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const old = btn.textContent;
    btn.textContent = 'کپی شد';
    setTimeout(() => { btn.textContent = old; }, 1400);
  }).catch(() => toast('کپی کردن ممکن نشد', 'error'));
}

function failLogin(message) {
  const box = qs('#loginAlert');
  box.textContent = message;
  box.classList.remove('hidden', 'ok');
  box.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 260 });
}

function showLogin() {
  qs('#loginView').classList.remove('hidden');
  qs('#appView').classList.add('hidden');
  if (clockTimer) clearInterval(clockTimer);
}

/* ═══════════════ تم روشن / تاریک ═══════════════ */

function getTheme() {
  try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; }
  catch (e) { return 'dark'; }
}

function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* ذخیره‌سازی در دسترس نیست */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'light' ? '#eef2f9' : '#070b16');
}

function paintThemeBtn() {
  const btn = qs('#themeBtn');
  if (!btn) return;
  const light = document.documentElement.getAttribute('data-theme') === 'light';
  btn.innerHTML = icon(light ? 'sun' : 'moon', 19);
  btn.title = light ? 'حالت تاریک' : 'حالت روشن';
}

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
  paintThemeBtn();
  toast(next === 'light' ? 'تم روشن فعال شد' : 'تم تاریک فعال شد', 'info');
}

/* ═══════════════ پوسته اپلیکیشن ═══════════════ */

function moduleFor(role) { return role === 'manager' ? adminPanel : playerPanel; }

function startApp(session) {
  view.role = session.role;
  view.playerId = session.playerId || null;

  const nav = moduleFor(view.role).NAV;
  if (!view.page || !nav.some((n) => n.id === view.page)) view.page = nav[0].id;

  qs('#loginView').classList.add('hidden');
  qs('#appView').classList.remove('hidden');
  document.body.classList.remove('no-scroll');

  paintShell();
  bindShellEvents();
  startClock();
  syncFromHash(true);
}

function paintShell() {
  const isMgr = view.role === 'manager';
  const me = isMgr ? null : S.getPlayer(view.playerId);
  const mod = moduleFor(view.role);

  qs('#sideRoleLabel').textContent = isMgr ? 'پنل مدیریت باشگاه' : 'پنل بازیکن';
  const name = isMgr ? (S.settings().coachName || 'مدیر باشگاه') : me.name;
  const sub = isMgr ? 'دسترسی کامل مدیریتی' : (me.position ? `${me.position} — ${J.toFa(me.nationalId)}` : J.toFa(me.nationalId));

  qs('#sideUserName').textContent = name;
  qs('#sideUserSub').textContent = sub;
  qs('#topUserName').textContent = name;
  qs('#topUserRole').textContent = isMgr ? 'مدیر باشگاه' : 'بازیکن';
  const photo = isMgr ? '' : (me && me.photo) || '';
  qs('#sideAvatar').outerHTML = avatarHTML(name, 40, '', photo).replace('class="avatar ', 'id="sideAvatar" class="avatar ');
  qs('#topAvatar').outerHTML = avatarHTML(name, 38, '', photo).replace('class="avatar ', 'id="topAvatar" class="avatar ');

  // ناوبری کناری
  const nav = qs('#sideNav');
  nav.innerHTML = navMarkup(mod.NAV, view.page);

  // ناوبری موبایل
  const mnav = qs('#mobileNav');
  const picks = mod.MOBILE || mod.NAV.slice(0, 4).map((n) => n.id);
  mnav.innerHTML = picks.map((id) => {
    const item = mod.NAV.find((n) => n.id === id);
    if (!item) return '';
    return `<button data-go="${id}" class="${id === view.page ? 'active' : ''}">${icon(item.icon, 19)}<span>${esc(item.short || item.label)}</span></button>`;
  }).join('') + `<button data-go="${isMgr ? 'annual' : 'messages'}" class="">${icon(isMgr ? 'calendar' : 'bell', 19)}<span>${isMgr ? 'سالانه' : 'پیام‌ها'}</span></button>`;

  paintBellBadge();
}

function navMarkup(list, current) {
  return list.map((n) => {
    const badgeHTML = n.badge ? `<i class="nav-badge">${J.toFa(n.badge())}</i>` : '';
    return `<button class="nav-item ${n.id === current ? 'active' : ''}" data-go="${n.id}">
      ${icon(n.icon, 19)}<span>${esc(n.label)}</span>${badgeHTML}
    </button>`;
  }).join('');
}

function paintBellBadge() {
  const el = qs('#bellBadge');
  let count = 0;
  if (view.role === 'manager') {
    count = S.pendingTuitionList().length;
  } else {
    count = S.unreadCount(view.playerId);
  }
  if (count > 0) {
    el.textContent = J.toFa(count);
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function bindShellEvents() {
  const side = qs('#sidebar');
  const scrim = qs('#appScrim');
  const closeSide = () => { side.classList.remove('open'); scrim.classList.remove('show'); };
  qs('#menuBtn').onclick = () => { side.classList.add('open'); scrim.classList.add('show'); };
  qs('#sideClose').onclick = closeSide;
  scrim.onclick = closeSide;

  document.addEventListener('click', (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      navigate(goBtn.getAttribute('data-go'));
      closeSide();
    }
  });

  qs('#logoutBtn').onclick = doLogout;
  qs('#topLogoutBtn').onclick = doLogout;
  qs('#themeBtn').onclick = toggleTheme;

  qs('#bellBtn').onclick = () => openBell();
}

async function doLogout() {
  const ok = await confirmBox({ title: 'خروج از حساب', text: 'آیا می‌خواهید از حساب کاربری خود خارج شوید؟', okText: 'خروج', ico: 'logout' });
  if (!ok) return;
  S.setSession(null);
  view.page = null;
  showLogin();
  location.hash = '';
  toast('با موفقیت خارج شدید', 'info');
}

function startClock() {
  const tick = () => {
    qs('#clockTime').textContent = J.clockNow();
    qs('#clockDate').textContent = J.longDate(J.todayStr());
  };
  tick();
  clearInterval(clockTimer);
  clockTimer = setInterval(tick, 20000);
}

/* ═══════════════ مسیریابی ═══════════════ */

function navigate(page) {
  view.page = page;
  location.hash = `#/${view.role}/${page}`;
  renderCurrent();
}

function syncFromHash(initial = false) {
  const hash = (location.hash || '').replace(/^#\/?/, '');
  const [role, page] = hash.split('/');
  if (role === view.role && page) view.page = page;
  if (initial && !page) location.hash = `#/${view.role}/${view.page}`;
  renderCurrent();
}

window.addEventListener('hashchange', () => {
  const hash = (location.hash || '').replace(/^#\/?/, '');
  const [role, page] = hash.split('/');
  if (role && role !== view.role) return;
  if (page && page !== view.page) {
    view.page = page;
    renderCurrent();
  }
});

async function renderCurrent() {
  if (!view.role) return;
  const mod = moduleFor(view.role);
  const navItem = mod.NAV.find((n) => n.id === view.page) || mod.NAV[0];
  view.page = navItem.id;

  qs('#pageTitle').textContent = navItem.label;
  qs('#pageSub').textContent = navItem.sub || '';
  qs('#sideNav').innerHTML = navMarkup(mod.NAV, view.page);
  qsa('#mobileNav [data-go]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-go') === view.page));

  const host = qs('#page');
  host.innerHTML = `<div class="card" style="display:grid;place-items:center;padding:60px"><div class="spinner"></div></div>`;
  try {
    await mod.render(view.page, host, {
      role: view.role,
      player: view.role === 'player' ? S.getPlayer(view.playerId) : null,
      refresh: renderCurrent,
      go: navigate,
      openBell,
      repaint: paintShell,
    });
  } catch (err) {
    console.error(err);
    host.innerHTML = `<div class="alert-box red">${icon('alert', 20)}<div><b>خطا در نمایش این بخش</b><p>${esc(err.message || 'خطای نامشخص')}</p></div></div>`;
  }
  hydrateIcons(host);
  fxModule.scan(host);
  paintBellBadge();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ═══════════════ مرکز پیام‌ها و اطلاع‌رسانی ═══════════════ */

function openBell() {
  if (view.role === 'manager') openManagerBell();
  else openPlayerBell();
}

function openManagerBell() {
  const pend = S.pendingTuitionList();
  const msgs = S.messages().slice(0, 24);
  const body = `
    ${pend.length ? `<div class="stack">
      ${sectionHead('رسیدهای در انتظار تایید', `${J.toFa(pend.length)} رسید جدید برای بررسی`, '', 'wallet')}
      ${pend.slice(0, 5).map((x) => `<div class="msg unread">
        <div class="msg-head">${icon('wallet', 16)}<b>${esc(x.player.name)}</b><small>${J.monthLabel(x.month)}</small></div>
        <p>رسید واریز شهریه ارسال شده و در انتظار تایید شماست.</p>
        <button class="btn btn-primary btn-sm" data-goto-tuition>بررسی در صفحه شهریه</button>
      </div>`).join('')}
    </div>` : ''}
    <div class="stack">
      ${sectionHead('پیام‌های ارسالی اخیر', 'گزارش‌های ارسال‌شده به بازیکنان و والدین', `<button class="btn btn-ghost btn-sm" data-read-all>همه خوانده شد</button>`, 'send')}
      ${msgs.length ? msgs.map((m) => {
    const p = S.getPlayer(m.playerId);
    return `<div class="msg ${m.read ? '' : 'unread'}">
          <div class="msg-head">${icon(m.audience === 'parent' ? 'users' : 'football', 16)}
            <b>${esc(p ? p.name : 'بازیکن')}</b>
            ${badge(m.audience === 'parent' ? 'والدین' : 'بازیکن', m.audience === 'parent' ? 'violet' : 'sky')}
            <small>${J.toFa(m.date)} • ${J.toFa(m.time)}</small>
          </div>
          <p><b>${esc(m.title)}</b><br>${esc(m.body)}</p>
        </div>`;
  }).join('') : emptyState('bell', 'پیامی وجود ندارد', 'پیام‌های ارسالی به بازیکنان و والدین اینجا نمایش داده می‌شود.')}
    </div>`;

  const dr = openDrawer({
    title: 'مرکز اطلاع‌رسانی',
    subtitle: 'پیام‌ها و اعلان‌های باشگاه',
    body,
    onMount(api) {
      const btn = api.root.querySelector('[data-read-all]');
      if (btn) btn.onclick = () => { S.markRead(S.messages().map((m) => m.id)); toast('همه پیام‌ها خوانده شد'); dr.close(); openManagerBell(); };
      const t = api.root.querySelector('[data-goto-tuition]');
      if (t) t.onclick = () => { dr.close(); navigate('tuition'); };
    },
  });
}

function openPlayerBell() {
  const me = S.getPlayer(view.playerId);
  if (!me) return;
  const msgs = S.messages({ playerId: me.id });
  const unread = msgs.filter((m) => !m.read);
  if (unread.length) S.markRead(unread.map((m) => m.id));

  const body = `
    <div class="stack">
      ${sectionHead(`${J.toFa(msgs.length)} پیام`, 'اعلان‌های تمرین، گزارش و شهریه', '', 'bell')}
      ${msgs.length ? msgs.map((m) => `<div class="msg ${m.read ? '' : 'unread'}">
        <div class="msg-head">${icon(m.kind === 'tuition' ? 'wallet' : m.kind === 'report' ? 'clipboard' : m.kind === 'plan' ? 'calendar' : m.kind === 'attendance' ? 'check' : 'info', 16)}
          <b>${esc(m.title)}</b>
          ${badge(m.audience === 'parent' ? 'برای والدین' : 'برای بازیکن', m.audience === 'parent' ? 'violet' : 'emerald')}
          <small>${J.toFa(m.date)}</small>
        </div>
        <p>${esc(m.body)}</p>
      </div>`).join('') : emptyState('bell', 'پیام جدیدی ندارید', 'اعلان‌های تمرین و گزارش‌ها اینجا نمایش داده می‌شود.')}
    </div>`;
  openDrawer({ title: 'پیام‌های من', subtitle: 'اعلان‌ها و گزارش‌های باشگاه', body, onMount: () => paintBellBadge() });
}

/* ═══════════════ شروع ═══════════════ */

let booted = false;
function bootOnce() {
  if (booted) return;
  booted = true;
  boot();
}

document.addEventListener('DOMContentLoaded', bootOnce);
if (document.readyState !== 'loading') bootOnce();

export { navigate, renderCurrent, toast, promptBox };
