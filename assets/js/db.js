/**
 * لایه ذخیره‌سازی فایل‌ها روی IndexedDB
 * فایل‌های تمرین (word / pptx / mkv / pdf / تصویر) و رسیدهای واریز در این لایه نگهداری می‌شوند.
 */

const DB_NAME = 'arena_club_files';
const DB_VERSION = 1;
const STORE = 'files';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('مرورگر شما از IndexedDB پشتیبانی نمی‌کند'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(mode) {
  return openDB().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

function idb(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function newFileId() {
  return 'f_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

/** ذخیره یک فایل و بازگرداندن شناسه آن */
export async function saveFile(file) {
  const id = newFileId();
  const record = {
    id,
    name: file.name,
    type: file.type || extToMime(file.name),
    size: file.size,
    createdAt: new Date().toISOString(),
    blob: file.slice(0, file.size, file.type || extToMime(file.name)),
  };
  const store = await tx('readwrite');
  await idb(store.put(record, id));
  return { id, name: record.name, type: record.type, size: record.size };
}

/** ذخیره چند فایل به صورت موازی */
export async function saveFiles(files) {
  const list = [];
  for (const f of files) list.push(await saveFile(f));
  return list;
}

export async function getFile(id) {
  if (!id) return null;
  try {
    const store = await tx('readonly');
    const rec = await idb(store.get(id));
    return rec || null;
  } catch (e) {
    return null;
  }
}

const urlCache = new Map();

/** آدرس قابل استفاده از فایل برای نمایش یا دانلود */
export async function getFileURL(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const rec = await getFile(id);
  if (!rec) return null;
  const url = URL.createObjectURL(rec.blob);
  urlCache.set(id, url);
  return url;
}

/** اطلاعات چند فایل بدون ساخت آدرس */
export async function getFilesMeta(ids = []) {
  const out = [];
  for (const id of ids) {
    const rec = await getFile(id);
    if (rec) out.push({ id: rec.id, name: rec.name, type: rec.type, size: rec.size });
  }
  return out;
}

export async function deleteFile(id) {
  if (!id) return;
  const url = urlCache.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    urlCache.delete(id);
  }
  const store = await tx('readwrite');
  await idb(store.delete(id));
}

export async function clearAll() {
  urlCache.forEach((u) => URL.revokeObjectURL(u));
  urlCache.clear();
  const store = await tx('readwrite');
  await idb(store.clear());
}

function extToMime(name = '') {
  const ext = name.split('.').pop().toLowerCase();
  const map = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    mp4: 'video/mp4',
    mkv: 'video/x-matroska',
    mov: 'video/quicktime',
    txt: 'text/plain',
    zip: 'application/zip',
  };
  return map[ext] || 'application/octet-stream';
}

/** دریافت یک فایل از کاربر با پنجره انتخاب فایل */
export function pickFiles({ accept = '', multiple = false } = {}) {
  return new Promise((resolve) => {
    const input = document.getElementById('hiddenFileInput');
    input.value = '';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => {
      const files = Array.from(input.files || []);
      resolve(multiple ? files : files[0] || null);
    };
    input.click();
  });
}

/** نوع ساده فایل برای انتخاب آیکون و پیش‌نمایش */
export function kindOf(nameOrType = '') {
  const s = String(nameOrType).toLowerCase();
  if (s.includes('image') || /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(s)) return 'image';
  if (s.includes('video') || /\.(mp4|mkv|mov|avi|webm)$/.test(s)) return 'video';
  if (s.includes('pdf') || /\.pdf$/.test(s)) return 'pdf';
  if (s.includes('presentation') || /\.(ppt|pptx)$/.test(s)) return 'ppt';
  if (s.includes('word') || /\.(doc|docx)$/.test(s)) return 'word';
  if (s.includes('sheet') || s.includes('excel') || /\.(xls|xlsx|csv)$/.test(s)) return 'excel';
  return 'file';
}

export function fileSize(bytes = 0) {
  if (bytes < 1024) return bytes + ' بایت';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' کیلوبایت';
  return (bytes / 1024 / 1024).toFixed(2) + ' مگابایت';
}
