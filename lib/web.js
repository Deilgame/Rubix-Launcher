// RUBIX Launcher 1.3.3
'use strict';
// Сетевой слой для сайтов «как у браузера» (Minecraft Inside, OptiFine).
// Обычный fetch у таких сайтов часто получает 403 от защиты от ботов, поэтому:
//   1) сначала запрос через сетевой стек Chromium (electron.net) с браузерными заголовками;
//   2) если пришла страница-заглушка — открываем адрес в скрытом окне и забираем готовый HTML;
//   3) файлы при необходимости тоже качаем через скрытое окно (событие will-download).
const fs = require('fs');
const path = require('path');
const { net: enet, BrowserWindow } = require('electron');
const net = require('./net');

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const PARTITION = 'persist:rubix-web';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const headers = (referer, accept) => ({
  'User-Agent': BROWSER_UA,
  Accept: accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8',
  ...(referer ? { Referer: referer } : {}),
});

// похоже ли на страницу-заглушку защиты от ботов
const isChallenge = (status, html) =>
  status === 403 || status === 429 || status === 503 ||
  /Just a moment|cf-browser-verification|Checking your browser|ddos-guard|__js_p_|id="challenge-form"|Attention Required/i.test(String(html).slice(0, 6000));

async function viaWindow(url, timeout = 25000) {
  const w = new BrowserWindow({
    show: false, width: 1100, height: 760,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, partition: PARTITION, images: false },
  });
  try {
    w.webContents.setUserAgent(BROWSER_UA);
    const t0 = Date.now();
    await w.loadURL(url).catch(() => {});
    for (;;) {
      const html = await w.webContents.executeJavaScript('document.documentElement.outerHTML').catch(() => '');
      if (html && html.length > 800 && !isChallenge(200, html)) return html;
      if (Date.now() - t0 > timeout) throw new Error('Сайт не отдал страницу (защита от ботов). Открой его в браузере.');
      await sleep(700);
    }
  } finally {
    if (!w.isDestroyed()) w.destroy();
  }
}

async function fetchHtml(url, { referer } = {}) {
  try {
    const r = await enet.fetch(url, { headers: headers(referer), redirect: 'follow' });
    const text = await r.text();
    if (r.status === 404) throw Object.assign(new Error('HTTP 404: ' + url), { fatal: true });
    if (r.ok && !isChallenge(r.status, text)) return text;
  } catch (e) {
    if (e.fatal) throw e;
    // сеть/защита — пробуем скрытым окном
  }
  return viaWindow(url);
}

const absUrl = (href, base) => { try { return new URL(href.replace(/&amp;/g, '&'), base).href; } catch { return null; } }; // eslint-disable-line

const nameFromDisposition = (cd) => {
  if (!cd) return null;
  const m = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(cd) || /filename="?([^";]+)"?/i.exec(cd);
  if (!m) return null;
  try { return decodeURIComponent(m[1].trim().replace(/^"|"$/g, '')); } catch { return m[1].trim(); }
};

// Находит прямую ссылку на файл. Если по адресу страница-посредник — ищет в ней ссылку на файл.
async function resolveFile(url, referer, depth = 0) {
  const r = await enet.fetch(url, { headers: headers(referer, '*/*'), redirect: 'follow' });
  const ct = r.headers.get('content-type') || '';
  if (r.ok && !/text\/html/i.test(ct)) {
    const name = nameFromDisposition(r.headers.get('content-disposition')) || decodeURIComponent(path.basename(new URL(r.url || url).pathname));
    const size = Number(r.headers.get('content-length')) || 0;
    try { await r.body.cancel(); } catch {}
    return { url: r.url || url, name, size, referer };
  }
  const html = await r.text();
  if (!r.ok && !isChallenge(r.status, html)) throw new Error(`HTTP ${r.status}: ${url}`);
  if (depth >= 2) throw new Error('Не нашёл прямую ссылку на файл');
  const here = r.url || url;
  const pick =
    html.match(/(?:href|data-href|data-url)=["']([^"']+\.(?:jar|zip|mrpack|rar)(?:\?[^"']*)?)["']/i) ||
    html.match(/http-equiv=["']refresh["'][^>]*url=([^"'>\s]+)/i) ||
    html.match(/(?:location(?:\.href)?\s*=\s*|location\.replace\()\s*["']([^"']+)["']/i);
  const next = pick && absUrl(pick[1], here);
  if (!next || next === here) throw Object.assign(new Error('Не нашёл прямую ссылку на файл'), { noLink: true });
  return resolveFile(next, here, depth + 1);
}

// Скачивание через скрытое окно (когда сайт не даёт файл обычным запросом)
function downloadViaWindow(url, destDir, { tracker } = {}) {
  return new Promise((resolve, reject) => {
    const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true, partition: PARTITION } });
    const ses = w.webContents.session;
    let timer;
    const finish = (err, val) => {
      clearTimeout(timer);
      ses.removeListener('will-download', onDl);
      if (!w.isDestroyed()) w.destroy();
      err ? reject(err) : resolve(val);
    };
    const onDl = (_ev, item) => {
      fs.mkdirSync(destDir, { recursive: true });
      const name = item.getFilename() || 'download.bin';
      const p = path.join(destDir, name);
      item.setSavePath(p);
      if (tracker) { tracker.addTotal(item.getTotalBytes(), 1); tracker.setFile(name); }
      let last = 0;
      item.on('updated', () => {
        const b = item.getReceivedBytes();
        if (tracker) tracker.addBytes(b - last);
        last = b;
        if (net.ctl.cancelled) item.cancel();
      });
      item.once('done', (_e, state) => (state === 'completed' ? finish(null, { path: p, name }) : finish(net.ctl.cancelled ? Object.assign(new Error('Загрузка отменена'), { cancelled: true }) : new Error('Скачивание не удалось: ' + state))));
    };
    ses.on('will-download', onDl);
    timer = setTimeout(() => finish(new Error('Сайт не начал отдавать файл')), 40000);
    w.webContents.setUserAgent(BROWSER_UA);
    w.loadURL(url).catch(() => {}); // при скачивании loadURL завершается ошибкой ERR_ABORTED — это нормально
  });
}

// Главная функция: качает файл по ссылке в папку destDir, возвращает { path, name }.
// pickName(name) может поменять имя файла (например, добавить расширение).
async function downloadFile(url, destDir, { referer, tracker, pickName } = {}) {
  let info;
  try {
    info = await resolveFile(url, referer);
  } catch (e) {
    if (e.cancelled) throw e;
    // обычный запрос не сработал — пробуем как браузер
    return downloadViaWindow(url, destDir, { tracker });
  }
  const name = pickName ? pickName(info.name) : info.name;
  const dest = path.join(destDir, name);
  if (tracker) { tracker.addTotal(info.size, 1); tracker.setFile(name); }
  try {
    await net.download(info.url, dest, {
      tracker,
      headers: headers(info.referer, '*/*'),
      fetch: (u, o) => enet.fetch(u, o),
    });
  } catch (e) {
    if (e.cancelled) throw e;
    return downloadViaWindow(url, destDir, { tracker });
  }
  return { path: dest, name };
}

module.exports = { fetchHtml, downloadFile, resolveFile, headers, BROWSER_UA };
