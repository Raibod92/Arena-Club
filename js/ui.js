/**
 * کامپوننت‌های رابط کاربری: آیکون، مودال، توست، تاریخ‌شمار شمسی، نمودار و کارت‌ها
 */

import * as J from './jalali.js';
import { getFileURL, kindOf, fileSize } from './db.js';

/* ═══════════════ آیکون‌ها ═══════════════ */

const F = true; // آیکون توپر
export const ICONS = {
  home: { p: ['M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'] },
  check: { p: ['M4 12.5l5 5L20 6.5'] },
  calendar: { p: ['M7 3v3M17 3v3M3.5 8.5h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 21H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 5z', 'M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01'] },
  chart: { p: ['M4 20V10M10 20V4M16 20v-7M2 20h20'] },
  wallet: { p: ['M3 7.5A2.5 2.5 0 0 1 5.5 5H18a1 1 0 0 1 1 1v2M3 7.5V18a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a1 1 0 0 0-1-1H5.5A2.5 2.5 0 0 1 3 7.5z', 'M16.5 13.2h.01'] },
  football: { p: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.6l3.6 2.6-1.4 4.2H9.8L8.4 10.2z', 'M12 3v4.6M4.2 9.6l4.2 1M19.8 9.6l-4.2 1M7.2 20.4l2.6-6M16.8 20.4l-2.6-6'] },
  trophy: { p: ['M8 4h8v5a4 4 0 0 1-8 0z', 'M8 5H5.5a2.5 2.5 0 0 0 2.5 5M16 5h2.5a2.5 2.5 0 0 1-2.5 5', 'M12 13v4M8.5 20h7M10 17h4'] },
  shield: { p: ['M12 3l7 3v6c0 4.2-2.9 7.7-7 9-4.1-1.3-7-4.8-7-9V6z'] },
  shieldCheck: { p: ['M12 3l7 3v6c0 4.2-2.9 7.7-7 9-4.1-1.3-7-4.8-7-9V6z', 'M9 12.2l2 2 4-4'] },
  user: { p: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'] },
  users: { p: ['M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.5 20a7 7 0 0 1 14 0', 'M17 11.4a3 3 0 1 0-1.8-5.3M18.5 20a6 6 0 0 0-2.6-4.9'] },
  idcard: { p: ['M3.5 6h17v12h-17z', 'M8 11.2a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z', 'M5.5 15.6c.6-1.4 1.9-2 2.5-2s1.9.6 2.5 2', 'M14 10h4M14 13h4'] },
  lock: { p: ['M7 11V8a5 5 0 0 1 10 0v3', 'M5.5 11h13v9h-13z', 'M12 14.6v1.6'] },
  key: { p: ['M15.2 4a4.3 4.3 0 1 1-4 6.1L4 17.3V21h3.7v-2.2h2.2v-2.2h2.2l1.5-1.5A4.3 4.3 0 0 1 15.2 4z'] },
  eye: { p: ['M2.5 12S6 6.6 12 6.6 21.5 12 21.5 12 18 17.4 12 17.4 2.5 12 2.5 12z', 'M12 14.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z'] },
  info: { p: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 11v5M12 8h.01'] },
  alert: { p: ['M12 4l9 16H3z', 'M12 10v4M12 17h.01'] },
  bell: { p: ['M18 16.5V11a6 6 0 1 0-12 0v5.5L4.5 18h15z', 'M10 21a2 2 0 0 0 4 0'] },
  close: { p: ['M6 6l12 12M18 6L6 18'] },
  menu: { p: ['M4 7h16M4 12h16M4 17h16'] },
  logout: { p: ['M15 12H4M8 8l-4 4 4 4', 'M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5'] },
  plus: { p: ['M12 5v14M5 12h14'] },
  minus: { p: ['M5 12h14'] },
  search: { p: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M16.5 16.5L21 21'] },
  edit: { p: ['M4 20h4L20 8l-4-4L4 16z', 'M14 6l4 4'] },
  trash: { p: ['M4 7h16M9.5 7V4.5h5V7', 'M6.5 7l1 13h9l1-13', 'M10 11v6M14 11v6'] },
  send: { p: ['M20.5 3.5L3 10.6l6.8 2.8 2.8 7z', 'M20.5 3.5L9.8 13.4'] },
  upload: { p: ['M12 16.5V4M8 8l4-4 4 4', 'M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3'] },
  download: { p: ['M12 4v12M8 12l4 4 4-4', 'M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1'] },
  play: { p: ['M8.5 5.5l10 6.5-10 6.5z'], fill: F },
  star: { p: ['M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z'], fill: F },
  clock: { p: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2'] },
  bolt: { p: ['M13.5 3L5.5 14h5l-1 7 8-11h-5z'], fill: F },
  route: { p: ['M6.5 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M17.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M6.5 8.5v5.5a4 4 0 0 0 4 4h4.5'] },
  target: { p: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 11.6v.8'] },
  heart: { p: ['M12 20.3S4.5 15.8 4.5 10.6A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 3.2c0 5.2-7.5 9.7-7.5 9.7z'] },
  lungs: { p: ['M12 4v9M9 10.4c0 3-1 5.1-3.4 5.1S3 13.2 3 10.7 4.6 6.2 7.2 6.2M15 10.4c0 3 1 5.1 3.4 5.1S21 13.2 21 10.7 19.4 6.2 16.8 6.2'] },
  money: { p: ['M3 7h18v10H3z', 'M12 14.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z', 'M6.4 12h.01M17.6 12h.01'] },
  clipboard: { p: ['M9 4.5h6v3H9z', 'M7 6H5.5v15h13V6H17', 'M9 12h6M9 16h4'] },
  dumbbell: { p: ['M6 9v6M3.5 11v2M18 9v6M20.5 11v2M6 12h12'] },
  megaphone: { p: ['M4 10v4l12 5V5z', 'M16 9h3a3 3 0 0 1 0 6h-3'] },
  flag: { p: ['M6 21V4M6 5h11.5l-2 4 2 4H6'] },
  filter: { p: ['M3.5 5h17l-6.8 8v6l-3.4-1.8V13z'] },
  refresh: { p: ['M20 12a8 8 0 1 1-2.4-5.7', 'M20 4v4.5h-4.5'] },
  camera: { p: ['M4 8h3l1.5-2h7L17 8h3v11H4z', 'M12 15.8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'] },
  image: { p: ['M4 5h16v14H4z', 'M8.5 10.2a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M4.5 17.5l5-5.2 3.4 3.4 3.2-3 4.4 4.3'] },
  video: { p: ['M3 6.5h12v11H3z', 'M15 10.5l6-3.5v10l-6-3.5z'] },
  word: { p: ['M7 3h7l4.5 4.5V21H7z', 'M14 3v4.5h4.5', 'M10 12.5l1.2 4 1.3-3 1.3 3 1.2-4'] },
  ppt: { p: ['M7 3h7l4.5 4.5V21H7z', 'M14 3v4.5h4.5', 'M10 17v-5h2.2a1.6 1.6 0 0 1 0 3.2H10'] },
  excel: { p: ['M7 3h7l4.5 4.5V21H7z', 'M14 3v4.5h4.5', 'M10.5 12l3 4M13.5 12l-3 4'] },
  pdf: { p: ['M7 3h7l4.5 4.5V21H7z', 'M14 3v4.5h4.5', 'M10 17v-5h2a1.6 1.6 0 0 1 0 3.2H10'] },
  file: { p: ['M6.5 3h7l4.5 4.5V21h-11.5z', 'M13.5 3v4.5H18'] },
  chevronLeft: { p: ['M15 6l-6 6 6 6'] },
  chevronRight: { p: ['M9 6l6 6-6 6'] },
  chevronDown: { p: ['M6 9l6 6 6-6'] },
  grid: { p: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'] },
  list: { p: ['M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'] },
  print: { p: ['M7 8V3h10v5', 'M7 18H5V10h14v8h-2', 'M7 14h10v7H7z'] },
  sparkles: { p: ['M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z', 'M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z'] },
  wifi: { p: ['M5 12.5a10 10 0 0 1 14 0', 'M8 16a6 6 0 0 1 8 0', 'M12 19.5h.01'] },
  pin: { p: ['M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z', 'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'] },
  phone: { p: ['M6 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5z'] },
  moon: { p: ['M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z'] },
  sun: { p: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4'] },
  glasses: { p: ['M3 9c0 3 1.5 4.5 3.2 4.5S9.5 12 9.5 9zM14.5 9c0 3 1.5 4.5 3.2 4.5S21 12 21 9z', 'M9.5 10.5h5'] },
};

const ICON_ALIAS = { analysis: 'chart', finance: 'wallet', register: 'plus', profile: 'idcard', attendance: 'check', daily: 'calendar', activity: 'dumbbell', report: 'clipboard', annual: 'calendar', players: 'users' };

export function icon(name, size = 18, cls = '') {
  const key = ICONS[name] ? name : (ICON_ALIAS[name] || 'file');
  const def = ICONS[key];
  const filled = def.fill;
  const paths = def.p.map((d) => `<path d="${d}"/>`).join('');
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${filled ? 'currentColor' : 'none'}" stroke="${filled ? 'none' : 'currentColor'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

/** جایگزینی همه عناصر دارای data-icon با آیکون برداری */
export function hydrateIcons(scope = document) {
  scope.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.getAttribute('data-icon');
    const size = parseInt(el.getAttribute('data-size') || '18', 10);
    if (!name) return;
    el.innerHTML = icon(name, size);
    el.removeAttribute('data-icon');
  });
}

/* ═══════════════ ابزار عمومی ═══════════════ */

export function esc(str) {
  return String(str === undefined || str === null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function fa(n) { return J.toFa(n); }

export function money(n) {
  return J.toFa(Number(n || 0).toLocaleString('fa-IR'));
}

export function qs(sel, scope = document) { return scope.querySelector(sel); }
export function qsa(sel, scope = document) { return Array.from(scope.querySelectorAll(sel)); }

export function avatarHTML(name = '؟', size = 42, extra = '', photo = '') {
  if (photo) {
    return `<span class="avatar avatar-photo ${extra}" style="width:${size}px;height:${size}px"><img src="${esc(photo)}" alt="${esc(name)}" loading="lazy" /></span>`;
  }
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('');
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 360;
  return `<span class="avatar ${extra}" style="--av-h:${hash};width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px">${esc(initials)}</span>`;
}

/** کوچک‌سازی تصویر انتخاب‌شده و بازگرداندن آن به‌صورت dataURL (برای عکس بازیکن) */
export function resizeImage(file, max = 360, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type || '')) { reject(new Error('فایل انتخابی یک تصویر نیست')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن فایل ممکن نشد'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('تصویر نامعتبر است'));
      img.onload = () => {
        const ratio = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        try { resolve(canvas.toDataURL('image/jpeg', quality)); } catch (e) { resolve(String(reader.result)); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function badge(text, type = 'sky', ico) {
  return `<span class="tag tag-${type}">${ico ? icon(ico, 13) : ''}${esc(text)}</span>`;
}

export function emptyState(ico, title, text, action = '') {
  return `<div class="empty">
    <span class="empty-ic">${icon(ico, 36)}</span>
    <h4>${esc(title)}</h4>
    <p>${esc(text)}</p>
    ${action}
  </div>`;
}

export function sectionHead(title, sub = '', right = '', ico = '') {
  return `<div class="sec-head">
    <div class="sec-t">
      ${ico ? `<span class="sec-ic">${icon(ico, 18)}</span>` : ''}
      <div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    </div>
    ${right ? `<div class="sec-r">${right}</div>` : ''}
  </div>`;
}

export function statCard({ label, value, sub, ico, tone = 'emerald', trend }) {
  return `<div class="stat glass tone-${tone}">
    <div class="stat-top">
      <span class="stat-ic">${icon(ico, 20)}</span>
      ${trend ? `<span class="trend ${trend.dir || 'up'}">${icon(trend.dir === 'down' ? 'chevronDown' : 'chevronLeft', 12)}${esc(trend.text)}</span>` : ''}
    </div>
    <b class="stat-val">${value}</b>
    <span class="stat-label">${esc(label)}</span>
    ${sub ? `<small class="stat-sub">${sub}</small>` : ''}
  </div>`;
}

export function progressBar(percent, tone = 'emerald', label) {
  return `<div class="prog">
    ${label ? `<div class="prog-top"><span>${esc(label)}</span><b>${J.toFa(Math.round(percent))}٪</b></div>` : ''}
    <div class="prog-track"><span class="prog-fill tone-${tone}" style="width:${Math.max(0, Math.min(100, percent))}%"></span></div>
  </div>`;
}

/* ═══════════════ توست ═══════════════ */

export function toast(message, type = 'success', title = '') {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const ico = { success: 'check', error: 'alert', info: 'info', warn: 'alert' }[type] || 'info';
  el.innerHTML = `
    <span class="toast-ic">${icon(ico, 18)}</span>
    <div class="toast-body">
      ${title ? `<b>${esc(title)}</b>` : ''}
      <span>${esc(message)}</span>
    </div>
    <button class="toast-x">${icon('close', 14)}</button>`;
  wrap.appendChild(el);
  const kill = () => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  };
  el.querySelector('.toast-x').onclick = kill;
  setTimeout(kill, 4600);
}

/* ═══════════════ مودال ═══════════════ */

let modalStack = [];

export function openModal({ title, subtitle = '', body, footer = '', wide = false, onMount, onClose }) {
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="modal-scrim" data-close></div>
    <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
      <header class="modal-head">
        <div>
          <h3>${esc(title)}</h3>
          ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
        </div>
        <button class="icon-btn" data-close>${icon('close', 18)}</button>
      </header>
      <div class="modal-body">${body}</div>
      ${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}
    </div>`;
  document.body.classList.add('no-scroll');

  const api = {
    root,
    body: root.querySelector('.modal-body'),
    close() {
      root.classList.add('hidden');
      root.innerHTML = '';
      modalStack = modalStack.filter((x) => x !== api);
      if (!modalStack.length) document.body.classList.remove('no-scroll');
      if (onClose) onClose();
    },
  };
  modalStack.push(api);

  root.querySelectorAll('[data-close]').forEach((btn) => { btn.onclick = api.close; });
  hydrateIcons(root);
  if (onMount) onMount(api);
  return api;
}

export function closeAllModals() {
  [...modalStack].forEach((m) => m.close());
}

/** مودال تایید — خروجی: Promise<boolean> */
export function confirmBox({ title = 'تایید عملیات', text = '', okText = 'بله، انجام بده', cancelText = 'انصراف', danger = false, ico = 'alert' }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title,
      body: `<div class="confirm-box">
        <span class="confirm-ic ${danger ? 'danger' : ''}">${icon(ico, 26)}</span>
        <p>${esc(text)}</p>
      </div>`,
      footer: `<button class="btn btn-ghost" data-cancel>${esc(cancelText)}</button>
               <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(okText)}</button>`,
      onMount(api) {
        api.root.querySelector('[data-ok]').onclick = () => { done = true; api.close(); resolve(true); };
        api.root.querySelector('[data-cancel]').onclick = () => { done = true; api.close(); resolve(false); };
      },
      onClose() { if (!done) resolve(false); },
    });
  });
}

/** مودال ورودی متن — خروجی: Promise<string|null> */
export function promptBox({ title, label, value = '', placeholder = '', type = 'text', okText = 'ثبت' }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title,
      body: `<div class="field"><label>${esc(label)}</label>
        <div class="input-wrap plain"><input type="${type}" id="promptInput" value="${esc(value)}" placeholder="${esc(placeholder)}" /></div></div>`,
      footer: `<button class="btn btn-ghost" data-cancel>انصراف</button>
               <button class="btn btn-primary" data-ok>${esc(okText)}</button>`,
      onMount(api) {
        const input = api.root.querySelector('#promptInput');
        setTimeout(() => input.focus(), 60);
        const submit = () => {
          const v = input.value.trim();
          if (!v) { toast('این مقدار نمی‌تواند خالی باشد', 'error'); return; }
          done = true; api.close(); resolve(v);
        };
        input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
        api.root.querySelector('[data-ok]').onclick = submit;
        api.root.querySelector('[data-cancel]').onclick = () => { done = true; api.close(); resolve(null); };
      },
      onClose() { if (!done) resolve(null); },
    });
  });
}

/* ═══════════════ کشوی کناری (پیام‌ها) ═══════════════ */

export function openDrawer({ title, subtitle = '', body, onMount }) {
  const root = document.getElementById('drawerRoot');
  root.classList.remove('hidden');
  root.innerHTML = `
    <div class="drawer-scrim" data-close></div>
    <aside class="drawer">
      <header class="drawer-head">
        <div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
        <button class="icon-btn" data-close>${icon('close', 18)}</button>
      </header>
      <div class="drawer-body">${body}</div>
    </aside>`;
  const api = {
    root,
    body: root.querySelector('.drawer-body'),
    close() { root.classList.add('hidden'); root.innerHTML = ''; },
  };
  root.querySelectorAll('[data-close]').forEach((b) => { b.onclick = api.close; });
  hydrateIcons(root);
  if (onMount) onMount(api);
  return api;
}

/* ═══════════════ تاریخ‌شمار شمسی ═══════════════ */

export function datePickerHTML(name, value = '', opts = {}) {
  const { id = '', extraClass = '', attrs = '' } = opts;
  return `<div class="jdp ${extraClass}" data-jdp>
    <input type="text" class="jd-input" name="${esc(name)}" ${id ? `id="${id}"` : ''} value="${esc(value)}" readonly placeholder="۱۴۰۴/۰۹/۲۳" ${attrs} />
    <span class="jd-tail">${icon('calendar', 16)}</span>
    <div class="jd-pop"></div>
  </div>`;
}

function renderJdPop(pop, y, m, current, onPick) {
  const len = J.monthLength(y, m);
  const first = J.weekDay(y, m, 1);
  let cells = '';
  for (let i = 0; i < first; i += 1) cells += '<span class="jd-cell mute"></span>';
  for (let d = 1; d <= len; d += 1) {
    const isToday = J.todayStr() === J.fmt(y, m, d);
    const isSel = current && current.jy === y && current.jm === m && current.jd === d;
    cells += `<button type="button" class="jd-cell ${isToday ? 'today' : ''} ${isSel ? 'sel' : ''}" data-d="${d}">${J.toFa(d)}</button>`;
  }
  pop.innerHTML = `
    <div class="jd-head">
      <button type="button" data-nav="1">${icon('chevronRight', 15)}</button>
      <b>${J.J_MONTHS[m - 1]} ${J.toFa(y)}</b>
      <button type="button" data-nav="-1">${icon('chevronLeft', 15)}</button>
    </div>
    <div class="jd-week">${J.J_WEEK_SHORT.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="jd-grid">${cells}</div>
    <div class="jd-foot">
      <button type="button" class="jd-today">امروز</button>
      <button type="button" class="jd-clear">پاک کردن</button>
    </div>`;

  pop.querySelectorAll('[data-nav]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      const dir = parseInt(b.getAttribute('data-nav'), 10);
      let nm = m + dir;
      let ny = y;
      if (nm < 1) { nm = 12; ny -= 1; }
      if (nm > 12) { nm = 1; ny += 1; }
      renderJdPop(pop, ny, nm, current, onPick);
    };
  });
  pop.querySelectorAll('.jd-cell[data-d]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      onPick({ jy: y, jm: m, jd: parseInt(b.getAttribute('data-d'), 10) });
    };
  });
  pop.querySelector('.jd-today').onclick = (e) => { e.stopPropagation(); onPick(J.today()); };
  pop.querySelector('.jd-clear').onclick = (e) => { e.stopPropagation(); onPick(null); };
}

function initJdp(host) {
  if (host.dataset.jdpReady) return;
  host.dataset.jdpReady = '1';
  const input = host.querySelector('.jd-input');
  const pop = host.querySelector('.jd-pop');

  const openPop = () => {
    const cur = J.parse(input.value);
    const base = cur || J.today();
    renderJdPop(pop, base.jy, base.jm, cur, (picked) => {
      input.value = picked ? J.fmt(picked) : '';
      host.classList.remove('open');
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    host.classList.add('open');
  };

  input.addEventListener('click', (e) => {
    e.stopPropagation();
    if (host.classList.contains('open')) host.classList.remove('open');
    else { closeAllJdp(); openPop(); }
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') host.classList.remove('open'); });
}

function onDocClick(e) {
  if (!e.target.closest || !e.target.closest('[data-jdp]')) closeAllJdp();
}
function closeAllJdp() {
  qsa('[data-jdp].open').forEach((h) => h.classList.remove('open'));
}
document.addEventListener('click', onDocClick);

export function bindDatePickers(scope = document) {
  qsa('[data-jdp]', scope).forEach(initJdp);
}

export function dpValue(scope, name) {
  const el = scope.querySelector(`[name="${name}"]`);
  return el ? el.value.trim() : '';
}

/* ═══════════════ نمودارها ═══════════════ */

/** نمودار راداری برای آیتم‌های تحلیل */
export function radarChart(items, size = 260) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 34;
  const n = Math.max(items.length, 3);
  const pt = (i, val) => {
    const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(ang) * val, cy + Math.sin(ang) * val];
  };
  const rings = [0.25, 0.5, 0.75, 1].map((k) => {
    const pts = Array.from({ length: n }, (_, i) => pt(i, r * k).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="1"/>`;
  }).join('');
  const spokes = Array.from({ length: n }, (_, i) => {
    const [x, y] = pt(i, r);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.08)"/>`;
  }).join('');
  const dataPts = items.map((it, i) => {
    const pct = Math.max(0.04, Math.min(1, (it.value || 0) / (it.max || 100)));
    return pt(i, r * pct);
  });
  const poly = dataPts.map((p) => p.join(',')).join(' ');
  const dots = dataPts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="${items[i].color || '#00e29a'}"/>`).join('');
  const labels = items.map((it, i) => {
    const [x, y] = pt(i, r + 20);
    const anchor = Math.abs(x - cx) < 12 ? 'middle' : x > cx ? 'start' : 'end';
    return `<text x="${x}" y="${y + 4}" fill="#9fb0d0" font-size="10.5" text-anchor="${anchor}">${esc(it.short || it.label)}</text>`;
  }).join('');
  return `<svg class="radar" viewBox="0 0 ${size} ${size}" width="100%" height="${size}">
    <defs>
      <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#00e29a" stop-opacity=".45"/>
        <stop offset="1" stop-color="#4f8cff" stop-opacity=".28"/>
      </linearGradient>
      <linearGradient id="radarStroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#00e29a"/><stop offset="1" stop-color="#4f8cff"/>
      </linearGradient>
    </defs>
    ${rings}${spokes}
    <polygon points="${poly}" fill="url(#radarFill)" stroke="url(#radarStroke)" stroke-width="2"/>
    ${dots}${labels}
  </svg>`;
}

/** نمودار خطی/ستونی ستون‌های ساده با میله */
export function columnChart(items, opts = {}) {
  const { height = 170, tone = 'emerald', suffix = '' } = opts;
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<div class="cols" style="height:${height}px">
    ${items.map((i) => {
      const h = Math.max(3, Math.round((i.value / max) * (height - 44)));
      return `<div class="col" title="${esc(i.label)}: ${esc(i.value)}">
        <span class="col-val">${J.toFa(i.value)}${suffix}</span>
        <span class="col-bar tone-${i.tone || tone}" style="height:${h}px"></span>
        <span class="col-lab">${esc(i.short || i.label)}</span>
      </div>`;
    }).join('')}
  </div>`;
}

/** نمودار خطی با ناحیه رنگی */
export function lineChart(values, opts = {}) {
  const { width = 520, height = 180, max = 100, min = 0, unit = '' } = opts;
  const pad = 30;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const pts = values.map((v, i) => {
    const x = pad + i * step;
    const y = height - pad - ((v.value - min) / Math.max(1, max - min)) * (height - pad * 2);
    return { x, y, v };
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1].x},${height - pad} L${pad},${height - pad} Z`;
  return `<svg class="line-chart" viewBox="0 0 ${width} ${height}" width="100%" height="${height}">
    <defs>
      <linearGradient id="lcArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#00e29a" stop-opacity=".35"/>
        <stop offset="1" stop-color="#00e29a" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${[0, 1, 2, 3].map((k) => `<line x1="${pad}" y1="${pad + k * ((height - pad * 2) / 3)}" x2="${width - pad}" y2="${pad + k * ((height - pad * 2) / 3)}" stroke="rgba(255,255,255,.06)"/>`).join('')}
    <path d="${area}" fill="url(#lcArea)"/>
    <path d="${line}" fill="none" stroke="#00e29a" stroke-width="2.4" stroke-linejoin="round"/>
    ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="#071023" stroke="#00e29a" stroke-width="2"><title>${esc(p.v.label || '')}: ${J.toFa(p.v.value)}${unit}</title></circle>`).join('')}
    ${pts.filter((_, i) => i % Math.ceil(pts.length / 7) === 0).map((p) => `<text x="${p.x}" y="${height - 8}" fill="#8296b8" font-size="10" text-anchor="middle">${esc(p.v.short || p.v.label || '')}</text>`).join('')}
  </svg>`;
}

/** نمودار دایره‌ای حلقه‌ای */
export function donut(segments, opts = {}) {
  const { size = 148, thickness = 16, center = '' } = opts;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const arcs = segments.map((s) => {
    const len = (s.value / total) * c;
    const el = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${thickness}"
      stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})" stroke-linecap="butt"/>`;
    offset += len;
    return el;
  }).join('');
  return `<div class="donut-wrap" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${thickness}"/>
      ${arcs}
    </svg>
    <div class="donut-center">${center}</div>
  </div>`;
}

/* ═══════════════ فایل‌ها ═══════════════ */

const KIND_ICON = { image: 'image', video: 'video', pdf: 'pdf', ppt: 'ppt', word: 'word', excel: 'excel', file: 'file' };

export function kindBadge(kind) {
  const names = { image: 'تصویر', video: 'ویدیو', pdf: 'PDF', ppt: 'پاورپوینت', word: 'ورد', excel: 'اکسل', file: 'فایل' };
  return names[kind] || 'فایل';
}

export function fileRowHTML(meta, opts = {}) {
  const kind = kindOf(meta.type || meta.name);
  return `<div class="file-row ${opts.compact ? 'compact' : ''}" data-file="${esc(meta.id)}">
    <span class="file-ic k-${kind}">${icon(KIND_ICON[kind], 18)}</span>
    <div class="file-meta">
      <b title="${esc(meta.name)}">${esc(meta.name)}</b>
      <small>${kindBadge(kind)} • ${fileSize(meta.size || 0)}</small>
    </div>
    <div class="file-actions">
      <button type="button" class="icon-btn sm" data-file-open="${esc(meta.id)}" title="باز کردن">${icon('download', 16)}</button>
      <button type="button" class="icon-btn sm" data-file-peek="${esc(meta.id)}" title="پیش‌نمایش">${icon('eye', 16)}</button>
      ${opts.removable ? `<button type="button" class="icon-btn sm danger" data-file-del="${esc(meta.id)}" title="حذف">${icon('trash', 16)}</button>` : ''}
    </div>
  </div>`;
}

/** باز کردن فایل در تب جدید */
export async function openFileById(id) {
  const url = await getFileURL(id);
  if (!url) { toast('این فایل در دسترس نیست', 'error'); return; }
  window.open(url, '_blank');
}

/** پیش‌نمایش فایل در مودال */
export async function previewFileById(id, name = '') {
  const url = await getFileURL(id);
  if (!url) { toast('این فایل در دسترس نیست', 'error'); return; }
  const kind = kindOf(name);
  let body = '';
  if (kind === 'image') body = `<img class="preview-img" src="${url}" alt="${esc(name)}" />`;
  else if (kind === 'video') body = `<video class="preview-video" src="${url}" controls playsinline></video>`;
  else if (kind === 'pdf') body = `<iframe class="preview-frame" src="${url}" title="${esc(name)}"></iframe>`;
  else {
    body = `<div class="preview-generic">
      <span class="file-ic k-${kind} big">${icon(KIND_ICON[kind], 34)}</span>
      <p>پیش‌نمایش داخلی برای این نوع فایل پشتیبانی نمی‌شود. فایل را دانلود و با نرم‌افزار مناسب باز کنید.</p>
      <a class="btn btn-primary" href="${url}" download="${esc(name)}">${icon('download', 17)} دانلود فایل</a>
    </div>`;
  }
  openModal({
    title: name || 'پیش‌نمایش فایل',
    subtitle: kindBadge(kind),
    wide: kind !== 'image',
    body,
    footer: `<a class="btn btn-ghost" href="${url}" download="${esc(name)}">${icon('download', 16)} دانلود</a>
             <button class="btn btn-primary" data-close>بستن</button>`,
  });
}

/** فعال‌سازی دکمه‌های فایل در یک محدوده */
export function bindFileButtons(scope = document) {
  qsa('[data-file-open]', scope).forEach((b) => {
    b.onclick = () => openFileById(b.getAttribute('data-file-open'));
  });
  qsa('[data-file-peek]', scope).forEach((b) => {
    b.onclick = () => {
      const row = b.closest('[data-file]');
      const name = row ? row.querySelector('.file-meta b').textContent : '';
      previewFileById(b.getAttribute('data-file-peek'), name);
    };
  });
}

/* ═══════════════ جدول و فرم ═══════════════ */

export function optionList(items, selected, { valueKey = 'value', labelKey = 'label' } = {}) {
  return items.map((it) => {
    const v = typeof it === 'object' ? it[valueKey] : it;
    const l = typeof it === 'object' ? it[labelKey] : it;
    return `<option value="${esc(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${esc(l)}</option>`;
  }).join('');
}

export function playerOptions(list, selected, { withAll = false, allLabel = 'همه بازیکنان' } = {}) {
  return `${withAll ? `<option value="">${esc(allLabel)}</option>` : ''}
    ${list.map((p) => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.name)}${p.active === false ? ' (غیرفعال)' : ''}</option>`).join('')}`;
}

export function readForm(scope) {
  const data = {};
  qsa('input, select, textarea', scope).forEach((el) => {
    if (!el.name) return;
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
    else data[el.name] = el.value.trim();
  });
  return data;
}

export function formRow(label, inputHTML, hint = '') {
  return `<div class="field">
    <label>${esc(label)}</label>
    ${inputHTML}
    ${hint ? `<small class="hint">${esc(hint)}</small>` : ''}
  </div>`;
}

export function textInput(name, value = '', opts = {}) {
  const { placeholder = '', type = 'text', attrs = '', ico = '' } = opts;
  return `<div class="input-wrap ${ico ? '' : 'plain'}">
    ${ico ? icon(ico, 17) : ''}
    <input type="${type}" name="${esc(name)}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${attrs} />
  </div>`;
}

export function textArea(name, value = '', opts = {}) {
  const { placeholder = '', rows = 4 } = opts;
  return `<div class="input-wrap plain"><textarea name="${esc(name)}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(value)}</textarea></div>`;
}

export function selectInput(name, optionsHTML, attrs = '') {
  return `<div class="input-wrap plain select"><select name="${esc(name)}" ${attrs}>${optionsHTML}</select>${icon('chevronDown', 16)}</div>`;
}

/** جدول داده با پشتیبانی از سرستون‌های سفارشی */
export function tableHTML(headers, rows, opts = {}) {
  if (!rows.length) return opts.empty || '';
  return `<div class="table-wrap">
    <table class="table ${opts.compact ? 'compact' : ''}">
      <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr ${r.attrs || ''}>${r.cells.map((c, i) => `<td ${r.cellAttrs && r.cellAttrs[i] ? r.cellAttrs[i] : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  </div>`;
}

/** بخش بارگذاری فایل با کشیدن و رها کردن */
export function uploadBoxHTML(id, { title = 'افزودن فایل', hint = 'ورد، پاورپوینت، ویدیو mkv، تصویر یا PDF — کشیدن و رها کردن هم پشتیبانی می‌شود', accept = '', multiple = true } = {}) {
  return `<div class="upload-box" data-upload="${esc(id)}" data-accept="${esc(accept)}" data-multiple="${multiple ? '1' : '0'}">
    <span class="upload-ic">${icon('upload', 26)}</span>
    <b>${esc(title)}</b>
    <small>${esc(hint)}</small>
    <div class="upload-list" data-upload-list="${esc(id)}"></div>
  </div>`;
}

/** لیست فایل‌های انتخاب‌شده را در باکس نمایش می‌دهد (meta: {id,name,type,size}) */
export function paintUploadList(scope, uploadId, metas, { removable = true } = {}) {
  const list = scope.querySelector(`[data-upload-list="${uploadId}"]`);
  if (!list) return;
  list.innerHTML = metas.length
    ? metas.map((m) => fileRowHTML(m, { compact: true, removable })).join('')
    : '';
  bindFileButtons(list);
}
