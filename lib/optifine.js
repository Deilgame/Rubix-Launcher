// RUBIX Launcher 1.3.0
'use strict';
// Каталог OptiFine: все сборки для каждой версии Minecraft с официального optifine.net.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const web = require('./web');
const net = require('./net');

const BASE = 'https://optifine.net';
let cache = null;
const TTL = 30 * 60 * 1000;

function parseName(file) {
  const base = file.replace(/^preview_/i, '');
  const m = /^OptiFine_([0-9]+(?:\.[0-9]+)*)_HD_U_([A-Za-z0-9]+)(?:_(.+?))?\.jar$/i.exec(base);
  if (m) return { mc: m[1], build: m[2], extra: m[3] || '' };
  const loose = /^OptiFine_([0-9]+(?:\.[0-9]+)*)_(.+)\.jar$/i.exec(base);
  return loose ? { mc: loose[1], build: loose[2].replace(/_/g, ' '), extra: '' } : null;
}

// Страница optifine.net/downloads показывает не все сборки, поэтому добавляем полный список с зеркала BMCLAPI
// (там есть OptiFine для каждой версии игры, начиная со старых). Файлы всё равно скачиваются с optifine.net.
const MIRRORS = ['https://bmclapi2.bangbang93.com/optifine/versionList', 'https://bmclapi.bangbang93.com/optifine/versionList'];
async function fromSite() {
  const html = await web.fetchHtml(BASE + '/downloads');
  const out = [];
  for (const chunk of html.split(/<tr\b/i).slice(1)) {
    const row = chunk.replace(/&amp;/g, '&').replace(/%3F/gi, '?').replace(/%3D/gi, '=');
    const m = /adloadx\?f=((?:preview_)?OptiFine_[^"'&\s<>]+?\.jar)/i.exec(row);
    if (!m) continue;
    const file = decodeURIComponent(m[1]);
    const p = parseName(file);
    if (!p) continue;
    const forge = /Forge\s*([0-9][0-9.]*)/i.exec(row);
    const date = /\b(\d{1,2}\.\d{1,2}\.\d{4})\b/.exec(row) || /\b(\d{4}-\d{2}-\d{2})\b/.exec(row);
    out.push({ file, mc: p.mc, build: p.build, extra: p.extra, preview: /^preview_/i.test(file) || /pre\d|rc\d/i.test(p.extra), forge: forge ? forge[1] : '', date: date ? date[1] : '' });
  }
  return out;
}
// Запись зеркала → имя файла: берём filename, а если его нет — собираем из версии, типа и патча
function fileFromMirror(e) {
  if (e && typeof e.filename === 'string' && /^(?:preview_)?OptiFine_.+\.jar$/i.test(e.filename)) return e.filename;
  if (e && e.mcversion && e.type && e.patch) return `OptiFine_${e.mcversion}_${e.type}_${e.patch}.jar`;
  return null;
}
async function fromMirror() {
  let last;
  for (const url of MIRRORS) {
    try {
      const j = await net.getJSON(url);
      if (!Array.isArray(j)) throw new Error('неожиданный ответ зеркала');
      const out = [];
      for (const e of j) {
        const file = fileFromMirror(e);
        const p = file && parseName(file);
        if (!p) continue;
        out.push({ file, mc: p.mc, build: p.build, extra: p.extra, preview: /^preview_/i.test(file) || /pre\d|rc\d/i.test(p.extra), forge: '', date: '' });
      }
      if (out.length) return out;
    } catch (e) { last = e; }
  }
  throw last || new Error('зеркало пусто');
}
const verParts = (v) => String(v).split('.').map((n) => parseInt(n, 10) || 0);
function cmpMc(a, b) { const x = verParts(a), y = verParts(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }

async function list() {
  if (cache && Date.now() - cache.t < TTL) return cache.items;
  const [site, mirror] = await Promise.allSettled([fromSite(), fromMirror()]);
  const items = new Map();
  // сначала сайт (у него есть дата и версия Forge), затем дополняем зеркалом
  for (const x of [...(site.status === 'fulfilled' ? site.value : []), ...(mirror.status === 'fulfilled' ? mirror.value : [])]) {
    const key = x.file.replace(/^preview_/i, '').toLowerCase() + (/^preview_/i.test(x.file) ? '#p' : '');
    if (!items.has(key)) items.set(key, x);
  }
  const arr = [...items.values()];
  if (!arr.length) throw new Error('Не удалось получить список OptiFine (сайт optifine.net и зеркало недоступны или изменили формат).');
  // новые версии игры выше; внутри версии — стабильные раньше предварительных, свежие сборки выше
  arr.sort((a, b) => cmpMc(b.mc, a.mc) || (a.preview - b.preview) || String(b.build).localeCompare(String(a.build), 'en', { numeric: true }) || String(b.extra).localeCompare(String(a.extra), 'en', { numeric: true }));
  cache = { t: Date.now(), items: arr };
  return arr;
}

async function search(q) {
  const all = await list();
  const raw = (q.query || '').toLowerCase().trim();
  const withPreview = /pre|превью|preview/.test(raw);
  const text = raw.replace(/preview|превью/g, '').replace(/\s+/g, ' ').trim(); // слово «preview» только включает предварительные сборки
  let rows = all.filter((x) => (withPreview || !x.preview) && (!q.mc || x.mc === q.mc));
  if (text) rows = rows.filter((x) => `optifine ${x.mc} ${x.build} ${x.extra}`.toLowerCase().includes(text.replace(/\s+/g, ' ')) || x.mc.startsWith(text));
  const limit = 20, offset = (q.page || 0) * limit;
  return {
    ok: true,
    total: rows.length,
    hits: rows.slice(offset, offset + limit).map((x) => ({
      source: 'optifine',
      id: x.file,
      mc: x.mc,
      title: `OptiFine ${x.mc} HD U ${x.build}${x.extra ? ' ' + x.extra : ''}`,
      description: `Для Minecraft ${x.mc}${x.forge ? ' · Forge ' + x.forge : ''}${x.date ? ' · ' + x.date : ''}${x.preview ? ' · предварительная сборка' : ''}`,
      icon: null,
      downloads: null,
      author: 'sp614x',
      url: BASE + '/downloads',
    })),
  };
}

// optifine.net/adloadx?f=… → страница с настоящей ссылкой downloadx?f=…&x=…
async function resolveDownload(file) {
  const page = `${BASE}/adloadx?f=${encodeURIComponent(file)}`;
  const html = await web.fetchHtml(page, { referer: BASE + '/downloads' });
  const m = /(downloadx\?f=[^"'<>\s]+)/i.exec(html.replace(/&amp;/g, '&'));
  if (!m) throw new Error('Не нашёл ссылку на скачивание OptiFine — открой optifine.net вручную.');
  return { url: `${BASE}/${m[1]}`, referer: page };
}

// ───────────── OptiFine как отдельное ядро (без Forge) ─────────────
// Так же, как делают HMCL и официальный установщик: патчим клиент игры файлом OptiFine и запускаем через launchwrapper.
const verOf = (file) => String(file).replace(/^preview_/i, '').replace(/^OptiFine_/i, '').replace(/\.jar$/i, ''); // 1.20.1_HD_U_I6

// Версии игры, для которых есть OptiFine (стабильные и, если других нет, предварительные)
async function mcVersions() {
  const all = await list();
  return [...new Set(all.map((x) => x.mc))];
}
async function pickBuild(mc) {
  const all = (await list()).filter((x) => x.mc === mc);
  const stable = all.filter((x) => !x.preview);
  const pick = (stable.length ? stable : all)[0]; // список уже отсортирован: свежие сборки выше
  if (!pick) throw new Error(`Для Minecraft ${mc} нет OptiFine. Выбери другую версию игры.`);
  return pick;
}
function runJava(javaExe, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(javaExe, args, { windowsHide: true });
    let err = '';
    p.stdout.on('data', (d) => { err += d; });
    p.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => { p.kill(); reject(new Error('Установка OptiFine зависла (больше 3 минут)')); }, 180000);
    p.on('error', (e) => { clearTimeout(t); reject(e); });
    p.on('close', (code) => { clearTimeout(t); code === 0 ? resolve() : reject(new Error('Не удалось пропатчить игру файлом OptiFine: ' + (err.trim().split('\n').slice(-3).join(' ').slice(0, 300) || 'код ' + code))); });
  });
}

// Возвращает id версии для MCLC (version.custom). Если уже установлено — ничего не качает.
async function ensureCore({ root, mc, vjson, javaExe, tracker, wanted }) {
  const AdmZip = require('adm-zip');
  const b = wanted ? { file: wanted } : await pickBuild(mc);
  const ver = verOf(b.file);
  const id = `${mc}-OptiFine_${ver.slice(mc.length + 1)}`; // как у официального установщика: 1.20.1-OptiFine_HD_U_I6
  const libDir = path.join(root, 'libraries', 'optifine', 'OptiFine', ver);
  const patched = path.join(libDir, `OptiFine-${ver}.jar`);
  const vfile = path.join(root, 'versions', id, `${id}.json`);
  if (net.exists(patched) && net.exists(vfile)) return { id, build: ver };

  const vanilla = path.join(root, 'versions', mc, `${mc}.jar`);
  if (!net.exists(vanilla)) throw new Error(`Не найден файл игры ${mc}: OptiFine ставится поверх него`);

  tracker.setStage('Скачиваю OptiFine');
  const tmp = path.join(root, 'tmp');
  fs.mkdirSync(tmp, { recursive: true });
  const dl = await resolveDownload(b.file);
  const got = await web.downloadFile(dl.url, tmp, { referer: dl.referer, tracker, pickName: () => b.file.replace(/^preview_/i, '') });
  const installer = got.path;

  tracker.setStage('Устанавливаю OptiFine', { indeterminate: true });
  fs.mkdirSync(libDir, { recursive: true });
  const tmpOut = patched + '.tmp';
  try { fs.unlinkSync(tmpOut); } catch {}
  await runJava(javaExe, ['-Djava.awt.headless=true', '-cp', installer, 'optifine.Patcher', vanilla, installer, tmpOut]);
  if (!net.exists(tmpOut)) throw new Error('OptiFine не создал патч для игры');
  fs.renameSync(tmpOut, patched);

  // launchwrapper-of лежит внутри установщика; у старых сборок его нет — берём обычный launchwrapper 1.12
  let lwName;
  const lw = new AdmZip(installer).getEntries().find((e) => /^launchwrapper-of-([\d.]+)\.jar$/.test(e.entryName));
  if (lw) {
    const v = /^launchwrapper-of-([\d.]+)\.jar$/.exec(lw.entryName)[1];
    const dest = path.join(root, 'libraries', 'optifine', 'launchwrapper-of', v, `launchwrapper-of-${v}.jar`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, lw.getData());
    lwName = `optifine:launchwrapper-of:${v}`;
  } else {
    const dest = path.join(root, 'libraries', 'net', 'minecraft', 'launchwrapper', '1.12', 'launchwrapper-1.12.jar');
    if (!net.exists(dest)) await net.download('https://libraries.minecraft.net/net/minecraft/launchwrapper/1.12/launchwrapper-1.12.jar', dest, { sha1: '111e7bea9c968cdb3d06ef4632bf7ff0608288e9' });
    lwName = 'net.minecraft:launchwrapper:1.12';
  }
  try { fs.unlinkSync(installer); } catch {}

  const profile = {
    id,
    inheritsFrom: mc,
    type: 'release',
    time: new Date().toISOString(),
    releaseTime: vjson.releaseTime || new Date().toISOString(),
    mainClass: 'net.minecraft.launchwrapper.Launch',
    libraries: [{ name: `optifine:OptiFine:${ver}` }, { name: lwName }],
  };
  // до 1.12 аргументы одной строкой и профиль должен содержать их целиком, с 1.13 — список, достаточно добавки
  if (vjson.minecraftArguments) profile.minecraftArguments = `${vjson.minecraftArguments} --tweakClass optifine.OptiFineTweaker`;
  else profile.arguments = { game: ['--tweakClass', 'optifine.OptiFineTweaker'] };
  fs.mkdirSync(path.dirname(vfile), { recursive: true });
  fs.writeFileSync(vfile, JSON.stringify(profile, null, 2));
  return { id, build: ver };
}

module.exports = { search, resolveDownload, list, BASE, mcVersions, pickBuild, ensureCore, verOf };
