// RUBIX Launcher 1.2.2
'use strict';
const fs = require('fs');
const path = require('path');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');

const UA = 'RUBIX-Launcher/0.3.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => fs.existsSync(p);

async function getJSON(url, headers = {}) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
      if (!r.ok) {
        const body = (await r.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
        throw new Error(`HTTP ${r.status}: ${url}${body ? ' — ' + body : ''}`);
      }
      return await r.json();
    } catch (e) {
      last = e;
      if (/HTTP 4\d\d/.test(String(e.message))) break;
      await sleep(400 * (i + 1));
    }
  }
  throw last;
}
async function getText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
  return r.text();
}

// ───────────── Пауза / отмена ─────────────
// Одна глобальная операция за раз (запуск игры или установка проекта).
const cancelErr = () => Object.assign(new Error('Загрузка отменена'), { cancelled: true });
const ctl = {
  paused: false,
  cancelled: false,
  waiters: [],
  onCancel: [],
  tracker: null,
  reset() {
    this.paused = false;
    this.cancelled = false;
    this.onCancel = [];
    this.waiters.splice(0).forEach((f) => f());
  },
  pause(v) {
    this.paused = !!v && !this.cancelled;
    if (!this.paused) this.waiters.splice(0).forEach((f) => f());
    if (this.tracker) this.tracker.flush(true);
  },
  cancel() {
    this.cancelled = true;
    this.paused = false;
    this.waiters.splice(0).forEach((f) => f());
    for (const f of this.onCancel) { try { f(); } catch {} }
    if (this.tracker) this.tracker.flush(true);
  },
  // ждёт, пока снята пауза; при отмене бросает ошибку
  async gate() {
    while (this.paused && !this.cancelled) await new Promise((r) => this.waiters.push(r));
    if (this.cancelled) throw cancelErr();
  },
};

// ───────────── Трекер прогресса ─────────────
// Считает байты, файлы, скорость (скользящее окно 3 с) и ETA.
function createTracker(emit) {
  const t = {
    stage: '',
    file: '',
    bytes: 0,
    totalBytes: 0,
    filesDone: 0,
    filesTotal: 0,
    indeterminate: false,
    controllable: false, // true — можно пауза и отмена; 'cancel' — только отмена
    _samples: [],
    _last: 0,
  };
  const snapshot = () => {
    const now = Date.now();
    t._samples.push([now, t.bytes]);
    while (t._samples.length > 2 && now - t._samples[0][0] > 3000) t._samples.shift();
    const [t0, b0] = t._samples[0];
    const dt = (now - t0) / 1000;
    const speed = !ctl.paused && dt > 0.3 ? Math.max(0, (t.bytes - b0) / dt) : 0;
    const left = Math.max(0, t.totalBytes - t.bytes);
    let pct = 0;
    if (t.totalBytes > 0) pct = Math.min(100, Math.round((t.bytes / t.totalBytes) * 100));
    else if (t.filesTotal > 0) pct = Math.min(100, Math.round((t.filesDone / t.filesTotal) * 100));
    return {
      stage: t.stage,
      file: t.file,
      bytes: t.bytes,
      totalBytes: t.totalBytes,
      filesDone: t.filesDone,
      filesTotal: t.filesTotal,
      speed,
      eta: speed > 1024 && left > 0 ? Math.round(left / speed) : null,
      pct,
      indeterminate: t.indeterminate,
      controllable: t.controllable,
      paused: ctl.paused,
    };
  };
  t.flush = (force) => {
    const now = Date.now();
    if (!force && now - t._last < 120) return;
    t._last = now;
    emit(snapshot());
  };
  t.setStage = (stage, { reset = true, indeterminate = false, control } = {}) => {
    t.stage = stage;
    t.indeterminate = indeterminate;
    t.controllable = control === undefined ? !indeterminate : control;
    if (reset) {
      t.bytes = 0; t.totalBytes = 0; t.filesDone = 0; t.filesTotal = 0; t.file = ''; t._samples = [];
    }
    t.flush(true);
  };
  t.addTotal = (bytes, files = 0) => { t.totalBytes += bytes || 0; t.filesTotal += files; t.flush(); };
  t.addBytes = (n) => { t.bytes += n; t.flush(); };
  t.setFile = (name) => { t.file = name; t.flush(); };
  t.fileDone = () => { t.filesDone++; t.flush(); };
  ctl.reset();
  ctl.tracker = t;
  return t;
}

// ───────────── Скачивание ─────────────
// Потоком на диск (не держим файл в памяти — важно для больших модов и сборок),
// во временный .part с атомарным переименованием, с ретраями и проверкой sha1.
// Если соединение оборвалось (в том числе за время паузы), файл докачивается с того же места (HTTP Range).
const crypto = require('crypto');
async function hashFile(file, hash) {
  await new Promise((resolve, reject) => {
    const s = fs.createReadStream(file);
    s.on('data', (c) => hash.update(c));
    s.on('end', resolve);
    s.on('error', reject);
  });
}
async function download(url, dest, { sha1, tracker, retries = 3, headers: extraHeaders, fetch: fetchFn } = {}) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const tmp = dest + '.part';
  const rmTmp = () => { try { fs.unlinkSync(tmp); } catch {} };
  rmTmp();
  let have = 0; // байт уже лежит в .part
  let credited = 0; // сколько байт этого файла засчитано в прогресс
  const credit = (n) => { credited += n; if (tracker) tracker.addBytes(n); };
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let waited = false;
    try {
      await ctl.gate();
      const headers = extraHeaders ? { ...extraHeaders } : { 'User-Agent': UA };
      if (have > 0) headers.Range = `bytes=${have}-`;
      const r = await (fetchFn || fetch)(url, { headers, redirect: 'follow' });
      if (r.status === 416) { credit(-credited); have = 0; rmTmp(); attempt--; continue; } // диапазон устарел — качаем заново
      let append = false;
      if (have > 0 && r.status === 206) append = true;
      else if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
      else if (have > 0) { credit(-credited); have = 0; } // сервер не умеет докачку — этот файл с начала
      const hash = sha1 ? crypto.createHash('sha1') : null;
      if (hash && append) await hashFile(tmp, hash);
      const meter = new Transform({
        transform(chunk, _enc, cb) {
          const pass = () => {
            if (hash) hash.update(chunk);
            credit(chunk.length);
            cb(null, chunk);
          };
          if (ctl.cancelled) return cb(cancelErr());
          if (ctl.paused) { waited = true; ctl.gate().then(pass, cb); return; }
          pass();
        },
      });
      await pipeline(Readable.fromWeb(r.body), meter, fs.createWriteStream(tmp, { flags: append ? 'a' : 'w' }));
      if (hash && hash.digest('hex') !== String(sha1).toLowerCase()) {
        credit(-credited); have = 0; rmTmp();
        throw new Error('Контрольная сумма не совпала: ' + path.basename(dest));
      }
      fs.renameSync(tmp, dest);
      return;
    } catch (e) {
      last = e;
      if (e.cancelled) { credit(-credited); rmTmp(); throw e; }
      // сколько реально легло на диск — с того места и докачаем
      let onDisk = 0;
      try { onDisk = fs.statSync(tmp).size; } catch {}
      credit(onDisk - credited);
      have = onDisk;
      if (/HTTP 4\d\d/.test(String(e.message))) break; // 404 и т.п. ретраить бессмысленно
      if (waited) { attempt--; continue; } // соединение могло порваться за время паузы — это не ошибка
      if (attempt < retries) await sleep(600 * (attempt + 1));
    }
  }
  credit(-credited);
  rmTmp();
  throw last;
}

async function pool(items, n, fn) {
  let i = 0;
  const errors = [];
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        if (ctl.cancelled) return;
        try { await fn(items[idx], idx); } catch (e) { errors.push(e); }
      }
    })
  );
  if (errors.length) throw errors[0];
  if (ctl.cancelled) throw cancelErr();
}

const okSize = (p, size) => {
  try { const s = fs.statSync(p); return size ? s.size === size : s.size > 0; } catch { return false; }
};

// ───────────── Предзагрузка версии (параллельно) ─────────────
// MCLC качает файлы довольно последовательно. Мы заранее качаем всё в тех же путях
// в 32 потока, и MCLC потом видит готовые файлы и пропускает их.
function libAllowed(rules) {
  if (!rules) return true;
  const arch = process.arch === 'ia32' ? 'x86' : 'x64';
  let ok = false;
  for (const r of rules) {
    if (r.features) continue;
    const osOk = !r.os || ((!r.os.name || r.os.name === 'windows') && (!r.os.arch || r.os.arch === arch));
    if (osOk) ok = r.action === 'allow';
  }
  return ok;
}
function mavenPath(name) {
  const [g, a, v, c] = name.split('@')[0].split(':');
  return `${g.replace(/\./g, '/')}/${a}/${v}/${a}-${v}${c ? '-' + c : ''}.jar`;
}
function collectLibraryJobs(vjson, root) {
  const jobs = [];
  for (const lib of vjson.libraries || []) {
    if (!libAllowed(lib.rules)) continue;
    const d = lib.downloads;
    if (d && d.artifact && d.artifact.url) {
      jobs.push({ url: d.artifact.url, dest: path.join(root, 'libraries', d.artifact.path), sha1: d.artifact.sha1, size: d.artifact.size });
    } else if (!d && lib.name && lib.url) {
      // Fabric-стиль: только maven-координаты
      const p = mavenPath(lib.name);
      jobs.push({ url: lib.url.replace(/\/?$/, '/') + p, dest: path.join(root, 'libraries', p), sha1: lib.sha1, size: lib.size });
    }
    if (d && d.classifiers && lib.natives && lib.natives.windows) {
      const key = lib.natives.windows.replace('${arch}', process.arch === 'ia32' ? '32' : '64');
      const c = d.classifiers[key];
      if (c && c.url) jobs.push({ url: c.url, dest: path.join(root, 'libraries', c.path), sha1: c.sha1, size: c.size });
    }
  }
  return jobs;
}

async function runJobs(jobs, tracker, conc = 32) {
  const todo = jobs.filter((j) => !okSize(j.dest, j.size));
  if (!todo.length) return 0;
  tracker.addTotal(todo.reduce((s, j) => s + (j.size || 0), 0), todo.length);
  await pool(todo, conc, async (j) => {
    await ctl.gate();
    tracker.setFile(path.basename(j.dest));
    await download(j.url, j.dest, { sha1: j.sha1 && j.size ? j.sha1 : undefined, tracker });
    tracker.fileDone();
  });
  return todo.length;
}

async function prefetchVersion(vjson, root, tracker) {
  tracker.setStage('Скачиваю файлы игры');
  const jobs = [];
  const id = vjson.id;
  const cl = vjson.downloads && vjson.downloads.client;
  if (cl) jobs.push({ url: cl.url, dest: path.join(root, 'versions', id, `${id}.jar`), sha1: cl.sha1, size: cl.size });
  jobs.push(...collectLibraryJobs(vjson, root));

  // индекс ассетов
  const ai = vjson.assetIndex;
  if (ai) {
    const idxFile = path.join(root, 'assets', 'indexes', `${ai.id}.json`);
    if (!okSize(idxFile, ai.size)) await download(ai.url, idxFile, { sha1: ai.sha1 });
    const idx = JSON.parse(fs.readFileSync(idxFile, 'utf8'));
    const seen = new Set();
    for (const o of Object.values(idx.objects || {})) {
      if (seen.has(o.hash)) continue;
      seen.add(o.hash);
      const h2 = o.hash.slice(0, 2);
      jobs.push({ url: `https://resources.download.minecraft.net/${h2}/${o.hash}`, dest: path.join(root, 'assets', 'objects', h2, o.hash), sha1: o.hash, size: o.size });
    }
  }
  // json версии нужен установщикам Forge/NeoForge
  const vf = path.join(root, 'versions', id, `${id}.json`);
  if (!exists(vf)) { fs.mkdirSync(path.dirname(vf), { recursive: true }); fs.writeFileSync(vf, JSON.stringify(vjson)); }
  await runJobs(jobs, tracker);
}

module.exports = { ctl, UA, sleep, exists, getJSON, getText, createTracker, download, pool, okSize, prefetchVersion, collectLibraryJobs, runJobs };
