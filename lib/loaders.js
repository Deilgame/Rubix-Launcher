// RUBIX Launcher 1.3.2
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const net = require('./net');

const FORGE_PROMOS = 'https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json';
const FORGE_MAVEN = 'https://maven.minecraftforge.net/net/minecraftforge/forge';
const NEO_META = 'https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml';
const NEO_LEGACY_META = 'https://maven.neoforged.net/releases/net/neoforged/forge/maven-metadata.xml';
const NEO_MAVEN = 'https://maven.neoforged.net/releases/net/neoforged';

const FABRIC_META = 'https://meta.fabricmc.net/v2/versions';
const QUILT_META = 'https://meta.quiltmc.org/v3/versions';

const LOADERS = ['vanilla', 'fabric', 'quilt', 'forge', 'neoforge', 'optifine'];

// ───────────── Сравнение версий ─────────────
function vkey(v) {
  return String(v).split(/[.\-+]/).map((p) => (/^\d+$/.test(p) ? +p : p));
}
function vcmp(a, b) {
  const A = vkey(a), B = vkey(b);
  for (let i = 0; i < Math.max(A.length, B.length); i++) {
    const x = A[i], y = B[i];
    if (x === undefined) return typeof y === 'string' ? 1 : -1; // 1.0 > 1.0-beta
    if (y === undefined) return typeof x === 'string' ? -1 : 1;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return String(x) < String(y) ? -1 : 1;
  }
  return 0;
}
const mcAtLeast = (mc, min) => vcmp(mc, min) >= 0;

// ───────────── Списки версий (кэш на сессию) ─────────────
const cache = {};
async function cached(key, fn) {
  if (!cache[key]) cache[key] = fn().catch((e) => { delete cache[key]; throw e; });
  return cache[key];
}
async function mavenVersions(url) {
  const xml = await net.getText(url);
  return [...xml.matchAll(/<version>([^<]+)<\/version>/g)].map((m) => m[1]);
}
const forgePromos = () => cached('forge', () => net.getJSON(FORGE_PROMOS));
const neoVersions = () => cached('neo', () => mavenVersions(NEO_META));
const neoLegacyVersions = () => cached('neoLegacy', () => mavenVersions(NEO_LEGACY_META).catch(() => []));

function neoToMc(v) {
  const m = String(v).match(/^(\d+)\.(\d+)\./);
  if (!m) return null;
  const X = +m[1], Y = +m[2];
  return X >= 26 ? `${X}.${Y}` : Y > 0 ? `1.${X}.${Y}` : `1.${X}`;
}
function mcToNeoPrefix(mc) {
  if (mc.startsWith('1.')) {
    const p = mc.split('.');
    return `${p[1]}.${p[2] || 0}.`;
  }
  return mc + '.';
}

// Какие версии Minecraft поддерживает каждый загрузчик (для фильтра в выборе версии)
async function supportedGames() {
  const out = { fabric: [], quilt: [], forge: [], neoforge: [] };
  const tasks = [
    net.getJSON(`${FABRIC_META}/game`).then((l) => { out.fabric = l.map((x) => x.version); }),
    net.getJSON(`${QUILT_META}/game`).then((l) => { out.quilt = l.map((x) => x.version); }),
    forgePromos().then((j) => {
      out.forge = [...new Set(Object.keys(j.promos).map((k) => k.replace(/-(latest|recommended)$/, '')))].filter((mc) => mcAtLeast(mc, '1.12.2'));
    }),
    Promise.all([neoVersions(), neoLegacyVersions()]).then(([a, legacy]) => {
      const s = new Set(a.map(neoToMc).filter(Boolean));
      if (legacy.some((v) => v.startsWith('1.20.1-'))) s.add('1.20.1');
      out.neoforge = [...s];
    }),
  ];
  await Promise.allSettled(tasks);
  return out;
}

// ───────────── Fabric / Quilt ─────────────
// Оба загрузчика отдают готовый профиль версии (json) по одному и тому же принципу, отличаются адресом меты и именем профиля.
const PRE_RELEASE = /(alpha|beta|rc|pre|snapshot)/i;
async function ensureMetaLoader({ meta, prefix, title }, root, mc, wanted) {
  const loaders = await net.getJSON(`${meta}/loader/${mc}`);
  if (!loaders.length) throw new Error(`${title} пока не поддерживает Minecraft ${mc}`);
  // Fabric помечает стабильные сборки флагом stable, у Quilt флага нет: берём самую новую без alpha/beta/rc
  const l = (wanted && loaders.find((x) => x.loader.version === wanted))
    || loaders.find((x) => x.loader.stable)
    || loaders.find((x) => !PRE_RELEASE.test(x.loader.version))
    || loaders[0];
  const id = `${prefix}-${l.loader.version}-${mc}`;
  const file = path.join(root, 'versions', id, `${id}.json`);
  let prof;
  if (!net.exists(file)) {
    prof = await net.getJSON(`${meta}/loader/${mc}/${l.loader.version}/profile/json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(prof));
  } else prof = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { id, profile: prof, version: l.loader.version };
}
const ensureFabric = (root, mc, wanted) => ensureMetaLoader({ meta: FABRIC_META, prefix: 'fabric-loader', title: 'Fabric' }, root, mc, wanted);
const ensureQuilt = (root, mc, wanted) => ensureMetaLoader({ meta: QUILT_META, prefix: 'quilt-loader', title: 'Quilt' }, root, mc, wanted);

// ───────────── Forge / NeoForge ─────────────
async function resolveForge(mc, wanted) {
  if (!mcAtLeast(mc, '1.12.2')) throw new Error('Forge поддерживается начиная с Minecraft 1.12.2');
  if (wanted) return wanted;
  const j = await forgePromos();
  const v = j.promos[`${mc}-recommended`] || j.promos[`${mc}-latest`];
  if (!v) throw new Error(`Для Minecraft ${mc} нет Forge`);
  return v;
}
async function resolveNeo(mc, wanted) {
  if (mc === '1.20.1') {
    const list = (await neoLegacyVersions()).filter((v) => v.startsWith('1.20.1-'));
    if (wanted) return { legacy: true, version: wanted.startsWith('1.20.1-') ? wanted : `1.20.1-${wanted}` };
    if (!list.length) throw new Error('Для 1.20.1 нет NeoForge');
    return { legacy: true, version: list.sort(vcmp).pop() };
  }
  if (wanted) return { legacy: false, version: wanted };
  const prefix = mcToNeoPrefix(mc);
  const list = (await neoVersions()).filter((v) => v.startsWith(prefix));
  if (!list.length) throw new Error(`Для Minecraft ${mc} нет NeoForge`);
  const stable = list.filter((v) => !/(alpha|beta|snapshot|rc)/i.test(v));
  return { legacy: false, version: (stable.length ? stable : list).sort(vcmp).pop() };
}

function listVersionDirs(root) {
  try { return fs.readdirSync(path.join(root, 'versions')); } catch { return []; }
}
function runInstaller({ javaExe, jar, root, onLine }) {
  return new Promise((resolve, reject) => {
    const lp = path.join(root, 'launcher_profiles.json');
    if (!net.exists(lp)) fs.writeFileSync(lp, JSON.stringify({ profiles: {}, version: 3 }));
    const p = spawn(javaExe, ['-Djava.net.preferIPv4Stack=true', '-jar', jar, '--installClient', root], { cwd: root, windowsHide: true });
    net.ctl.onCancel.push(() => p.kill());
    const tail = [];
    const feed = (buf) => {
      for (const line of String(buf).split(/\r?\n/)) {
        const s = line.trim();
        if (!s) continue;
        tail.push(s);
        if (tail.length > 25) tail.shift();
        onLine && onLine(s);
      }
    };
    p.stdout.on('data', feed);
    p.stderr.on('data', feed);
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Установщик завершился с кодом ${code}:\n${tail.slice(-6).join('\n')}`))));
  });
}

// Делает json профиля самодостаточным: подставляет переменные, которые не все лаунчеры понимают.
function patchProfile(root, id) {
  const f = path.join(root, 'versions', id, `${id}.json`);
  let txt = fs.readFileSync(f, 'utf8');
  const lib = path.join(root, 'libraries').replace(/\\/g, '/');
  txt = txt.split('${library_directory}').join(lib).split('${classpath_separator}').join(process.platform === 'win32' ? ';' : ':');
  fs.writeFileSync(f, txt);
}

/**
 * Ставит Forge/NeoForge официальным установщиком (headless). Возвращает id версии для MCLC (version.custom).
 * ctx: { root, mc, loader, wanted, javaExe, tracker }
 */
async function ensureForgeLike({ root, mc, loader, wanted, javaExe, tracker }) {
  let version, url, candidates;
  if (loader === 'forge') {
    version = await resolveForge(mc, wanted);
    url = `${FORGE_MAVEN}/${mc}-${version}/forge-${mc}-${version}-installer.jar`;
    candidates = [`${mc}-forge-${version}`, `${mc}-forge${mc}-${version}`];
  } else {
    const r = await resolveNeo(mc, wanted);
    version = r.version;
    url = r.legacy ? `${NEO_MAVEN}/forge/${version}/forge-${version}-installer.jar` : `${NEO_MAVEN}/neoforge/${version}/neoforge-${version}-installer.jar`;
    candidates = r.legacy ? [`${mc}-forge-${version.replace(/^1\.20\.1-/, '')}`, `forge-${version}`] : [`neoforge-${version}`];
  }
  const done = (id) => net.exists(path.join(root, 'versions', id, `${id}.json`)) && net.exists(path.join(root, 'versions', id, '.rubix-ok'));
  const have = candidates.find(done);
  if (have) return { id: have, version };

  tracker.setStage(`Устанавливаю ${loader === 'forge' ? 'Forge' : 'NeoForge'} ${version}`, { indeterminate: true, control: 'cancel' });
  const jar = path.join(root, 'tmp', path.basename(url));
  tracker.setFile('Скачиваю установщик');
  await net.download(url, jar, { tracker });

  const before = new Set(listVersionDirs(root));
  tracker.setFile('Запускаю установщик (может занять пару минут)');
  let n = 0;
  await runInstaller({
    javaExe, jar, root,
    onLine: (line) => { n++; tracker.setFile(line.replace(/^\[?\d{2}:\d{2}:\d{2}\]?\s*/, '').slice(0, 90)); tracker.flush(true); },
  });
  try { fs.unlinkSync(jar); } catch {}

  let id = candidates.find((c) => net.exists(path.join(root, 'versions', c, `${c}.json`)));
  if (!id) {
    // нестандартное имя — ищем свежесозданную папку
    id = listVersionDirs(root).find((d) => !before.has(d) && net.exists(path.join(root, 'versions', d, `${d}.json`)));
  }
  if (!id) throw new Error('Установщик отработал, но профиль версии не найден');
  patchProfile(root, id);
  fs.writeFileSync(path.join(root, 'versions', id, '.rubix-ok'), '');
  return { id, version };
}

module.exports = { LOADERS, supportedGames, ensureFabric, ensureQuilt, ensureForgeLike, resolveForge, vcmp };
