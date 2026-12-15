/**
 * fx.js — لایه افکت‌های بصری پرمیوم باشگاه آرنا
 *
 * قابلیت‌ها:
 *   • ذرات متحرک روی بوم (#fxCanvas)
 *   • نورافکن دنبال‌کننده نشانگر (.spotlight با --mx/--my)
 *   • تیلت سه‌بعدی کارت‌ها (.stat / .p-card / .hero)
 *   • شمارنده افزایشی اعداد (.stat-val)
 *   • ظاهر شدن نرم با IntersectionObserver (.fx-reveal)
 *   • نوار پیشرفت اسکرول (#scrollProgress)
 *   • محو کردن اسپلش بارگذاری (#bootSplash)
 *
 * این ماژول کاملاً مستقل و امن است: در نبود عناصر، نبود پشتیبانی مرورگر
 * یا فعال بودن «کاهش حرکت»، بی‌صدا و بدون خطا نادیده گرفته می‌شود.
 */

const HAS_MQ = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
const RM = HAS_MQ ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
const FINE_POINTER = HAS_MQ ? window.matchMedia('(hover: hover) and (pointer: fine)').matches : false;
// روی صفحه‌های کوچک یا دستگاه‌های لمسی، جلوه‌های سنگین (ذرات و نورافکن) غیرفعال می‌شوند
const COARSE = HAS_MQ ? window.matchMedia('(pointer: coarse)').matches : false;
const SMALL = HAS_MQ ? window.matchMedia('(max-width: 760px)').matches : false;
const LITE = COARSE || SMALL;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const REVEAL_SEL = '.card, .sec-head, .msg, .login-brand, .login-card';
const TILT_SEL = '.stat, .p-card, .hero';

let booted = false;
let revealIO = null;
let counterIO = null;

/* ═══════════════ کمکی‌ها ═══════════════ */

function qsa(sel, scope) {
  try { return Array.from((scope || document).querySelectorAll(sel)); }
  catch (e) { return []; }
}

function toFa(value) { return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[+d]); }
function toEn(value) { return String(value).replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))); }

function fmtFa(n) {
  try { return Number(n).toLocaleString('fa-IR'); }
  catch (e) { return toFa(n); }
}

/** رشته عددی (با ارقام فارسی) را به پیشوند/عدد/پسوند تفکیک می‌کند. */
function splitNumber(text) {
  const str = String(text == null ? '' : text).trim();
  const first = str.search(/[۰-۹0-9]/);
  if (first < 0) return null;
  let last = -1;
  for (let i = 0; i < str.length; i += 1) if (/[۰-۹0-9]/.test(str[i])) last = i;
  const raw = str.slice(first, last + 1);
  if (/[.٫]/.test(raw)) return null; // اعداد اعشاری: دست نمی‌زنیم
  const digits = toEn(raw).replace(/\D/g, '');
  if (!digits) return null;
  const target = parseInt(digits, 10);
  if (!Number.isFinite(target) || target <= 0) return null;
  return { prefix: str.slice(0, first), suffix: str.slice(last + 1), target };
}

/* ═══════════════ ۱) ناظرها (ظاهر شدن + شمارنده) ═══════════════ */

function ensureObservers() {
  if (typeof IntersectionObserver === 'undefined') return;
  if (!revealIO) {
    revealIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        revealIO.unobserve(en.target);
        const el = en.target;
        el.classList.add('in');
        window.setTimeout(() => {
          el.classList.remove('fx-reveal', 'in');
          el.style.transitionDelay = '';
        }, 760);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  }
  if (!counterIO) {
    counterIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        counterIO.unobserve(en.target);
        runCounter(en.target);
      });
    }, { threshold: 0.3 });
  }
}

function runCounter(el) {
  if (el.dataset.fxDone) return;
  el.dataset.fxDone = '1';
  const parsed = splitNumber(el.textContent);
  if (!parsed) return;
  const { prefix, suffix, target } = parsed;
  if (RM) { el.textContent = prefix + fmtFa(target) + suffix; return; }
  const dur = 900;
  const start = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = prefix + fmtFa(Math.round(target * ease(t))) + suffix;
    if (t < 1) requestAnimationFrame(step);
  };
  el.textContent = prefix + fmtFa(0) + suffix;
  requestAnimationFrame(step);
}

/* ═══════════════ ۲) اسکن محتوا (پس از هر رندر) ═══════════════ */

export function scan(root) {
  const scope = root && root.nodeType === 1 ? root : document;
  try {
    ensureObservers();

    // ظاهر شدن نرم
    qsa(REVEAL_SEL, scope).forEach((el, i) => {
      if (el.dataset.fxReveal) return;
      el.dataset.fxReveal = '1';
      el.classList.add('fx-reveal');
      el.style.transitionDelay = `${(i % 6) * 55}ms`;
      if (revealIO) revealIO.observe(el);
      else el.classList.add('in');
    });

    // شمارنده اعداد
    qsa('.stat-val', scope).forEach((el) => {
      if (el.dataset.fxCount) return;
      el.dataset.fxCount = '1';
      if (counterIO) counterIO.observe(el);
      else runCounter(el);
    });

    bindTilt(scope);
  } catch (e) { /* بدون خطا: ظاهر نهایی حفظ می‌شود */ }
}

/* ═══════════════ ۳) تیلت سه‌بعدی کارت‌ها ═══════════════ */

function bindTilt(scope) {
  if (!FINE_POINTER || RM) return;
  qsa(TILT_SEL, scope).forEach((el) => {
    if (el.dataset.fxTilt) return;
    el.dataset.fxTilt = '1';
    el.classList.add('fx-tilt');
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${(px * 6).toFixed(2)}deg) rotateX(${(-py * 6).toFixed(2)}deg) translateY(-2px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
}

/* ═══════════════ ۴) ذرات روی بوم ═══════════════ */

function initParticles() {
  const canvas = document.getElementById('fxCanvas');
  if (!canvas || RM || LITE || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const PALETTE = ['0,226,154', '79,140,255', '160,107,255', '53,224,255'];
  const LINK = 110;
  const LINK2 = LINK * LINK;
  let W = 0, H = 0, raf = 0, pts = [];

  const spawn = () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.8 + 0.6,
    vx: (Math.random() - 0.5) * 0.26,
    vy: (Math.random() - 0.5) * 0.26,
    a: Math.random() * 0.45 + 0.18,
    c: PALETTE[(Math.random() * PALETTE.length) | 0],
  });

  function resize() {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(W * dpr));
    canvas.height = Math.max(1, Math.floor(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(22, Math.min(78, Math.round((W * H) / 26000)));
    pts = Array.from({ length: count }, spawn);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < -12) p.x = W + 12; else if (p.x > W + 12) p.x = -12;
      if (p.y < -12) p.y = H + 12; else if (p.y > H + 12) p.y = -12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.c},${p.a})`;
      ctx.fill();
    }
    for (let i = 0; i < pts.length; i += 1) {
      for (let j = i + 1; j < pts.length; j += 1) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK2) {
          ctx.strokeStyle = `rgba(0,226,154,${((1 - d2 / LINK2) * 0.15).toFixed(3)})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(draw);
  }

  const play = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const pause = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };

  let rt = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(rt);
    rt = window.setTimeout(resize, 180);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(); else play();
  });

  resize();
  play();
}

/* ═══════════════ ۵) نورافکن دنبال‌کننده نشانگر ═══════════════ */

function initSpotlight() {
  if (!FINE_POINTER || RM) return;
  const layer = document.querySelector('.bg-layer') || document.documentElement;
  let queued = false;
  let mx = '50%', my = '38%';
  const apply = () => {
    queued = false;
    layer.style.setProperty('--mx', mx);
    layer.style.setProperty('--my', my);
  };
  window.addEventListener('mousemove', (e) => {
    mx = `${((e.clientX / window.innerWidth) * 100).toFixed(2)}%`;
    my = `${((e.clientY / window.innerHeight) * 100).toFixed(2)}%`;
    if (!queued) { queued = true; requestAnimationFrame(apply); }
  }, { passive: true });
}

/* ═══════════════ ۶) نوار پیشرفت اسکرول ═══════════════ */

function initScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  let queued = false;
  const apply = () => {
    queued = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 4 ? (doc.scrollTop / max) * 100 : 0;
    bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  };
  window.addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(apply); }
  }, { passive: true });
  window.addEventListener('resize', apply);
  apply();
}

/* ═══════════════ ۷) اسپلش بارگذاری ═══════════════ */

function settleSplash() {
  const el = document.getElementById('bootSplash');
  if (!el) return;
  const done = () => { if (el.parentNode) el.parentNode.removeChild(el); };
  window.setTimeout(done, 2000);
  window.addEventListener('pointerdown', done, { once: true });
}

/* ═══════════════ ۸) پایش مودال/کشو ═══════════════ */

function initMutationWatcher() {
  if (typeof MutationObserver === 'undefined') return;
  const targets = ['#modalRoot', '#drawerRoot']
    .map((s) => document.querySelector(s))
    .filter(Boolean);
  if (!targets.length) return;
  let queued = false;
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      targets.forEach((t) => scan(t));
    });
  });
  targets.forEach((t) => obs.observe(t, { childList: true, subtree: true }));
}

/* ═══════════════ ۹) راه‌اندازی ═══════════════ */

export function init() {
  if (booted) return;
  booted = true;
  try {
    initParticles();
    initSpotlight();
    initScrollProgress();
    settleSplash();
    initMutationWatcher();
    scan(document);
  } catch (e) { /* بی‌صدا */ }
}

/* ظاهر شدن فوری عناصر اگر ناظر پشتیبانی نشود */
if (typeof document !== 'undefined' && typeof IntersectionObserver === 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    qsa('.fx-reveal').forEach((el) => el.classList.add('in'));
  });
}
