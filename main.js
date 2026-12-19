// RUBIX Launcher 1.4.1
const { app, BrowserWindow, ipcMain, dialog, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const { Client } = require('minecraft-launcher-core');
const { Auth } = require('msmc');
const os = require('os');
const zlib = require('zlib');
const { Transform, Writable } = require('stream');
const { pipeline } = require('stream/promises');
const net = require('./lib/net');
const loaders = require('./lib/loaders');
const gpu = require('./lib/gpu');
const web = require('./lib/web');
const inside = require('./lib/inside');
const optifine = require('./lib/optifine');
const themes = require('./lib/themes');
const { DiscordRpc } = require('./lib/discord');

// ───────────────────────── Конфиг ─────────────────────────
// Если зарегистрируешь своё приложение в Azure — впиши client id сюда.
// null = использовать встроенный в msmc.
const AZURE_CLIENT_ID = null;
const AZURE_REDIRECT = 'https://login.live.com/oauth20_desktop.srf';

const APP_NAME = 'RUBIX';
const UA = net.UA;
const MANIFEST_URL = 'https://launchermeta.mojang.com/mc/game/version_manifest_v2.json';
const JAVA_ALL = 'https://launchermeta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json';

const ROOT = path.join(app.getPath('appData'), '.rubix');
const INSTANCES = path.join(ROOT, 'instances');
const PROFILES = path.join(ROOT, 'profiles'); // у каждой версии и загрузчика своя папка игры
const USER = app.getPath('userData');
const SETTINGS_FILE = path.join(USER, 'settings.json');
const SKINS_DIR = path.join(USER, 'skins');
const SKINS_INDEX = path.join(SKINS_DIR, 'index.json');

for (const d of [ROOT, INSTANCES, USER, SKINS_DIR]) fs.mkdirSync(d, { recursive: true });

// ───────────────────────── Настройки ─────────────────────────
const DEFAULTS = {
  ram: 4096,
  javaPath: '',
  curseforgeKey: '',
  theme: 'ruby',
  font: 'segoe',
  radius: 'normal',
  lowEnd: false,
  setupDone: false,
  minimizeOnLaunch: true,
  showSnapshots: false,
  selection: { kind: 'vanilla', mc: null },
  account: null, // { refresh, name, uuid }
  activeSkin: null,
  gpu: 'auto', // auto | integrated | discrete
  jvmArgs: '',
  optimizedGC: true,
  autoJvm: true, // автоматические JVM-аргументы и память под сборку
  bgImage: false, // свой фон лаунчера (файл background.jpg в папке данных)
  bgDim: 55, // затемнение фона, %
  bgBlur: 0, // размытие фона, px
  winter: false, // зимний режим (снег и зимний фон)
  winterBg: true, // зимний фон в зимнем режиме
  snow: true, // снегопад в зимнем режиме
  discordRpc: true,
  discordClientId: '', // Application ID с discord.com/developers
  pins: [], // закреплённые версии на главной
  instSort: 'recent', // сортировка списка установленных: recent | time | size | name
};
let settings = { ...DEFAULTS };
try {
  settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) };
} catch {}
// ── Сохранённые аккаунты: активный лежит в settings.account, все добавленные ещё и в settings.accounts ──
// Токены (refresh у Microsoft, accessToken у Ely.by) хранятся в списке целиком, поэтому переключаться можно без повторного входа.
const accId = (a) => `${a.type || 'microsoft'}:${a.uuid}`;
function syncAccounts() {
  if (!Array.isArray(settings.accounts)) settings.accounts = [];
  const a = settings.account;
  if (!a || !a.uuid) return;
  const rec = { ...a, type: a.type || 'microsoft' };
  const i = settings.accounts.findIndex((x) => accId(x) === accId(rec));
  if (i >= 0) settings.accounts[i] = rec; else settings.accounts.push(rec);
}
const saveSettings = () => { syncAccounts(); fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2)); };
syncAccounts(); // аккаунт, с которым лаунчер уже был, попадает в список сам

// ───────────────────────── Утилиты ─────────────────────────
let win;
const send = (ch, ...a) => win && !win.isDestroyed() && win.webContents.send(ch, ...a);

// ───────────── Discord Rich Presence ─────────────
const rpc = new DiscordRpc();
// Application ID приложения «RUBIX» с discord.com/developers. Это публичный номер, не секрет: он нужен, чтобы Discord
// показывал «Играет в RUBIX» с иконкой лаунчера. Если очистить, статус в Discord пропадёт (и переключатель в настройках скроется).
const DISCORD_APP_ID = '1570040715378036756';
const discordId = () => DISCORD_APP_ID || settings.discordClientId || '';
const rpcApply = () => rpc.configure({ enabled: settings.discordRpc, clientId: discordId() });
const LOADER_TITLE = { fabric: 'Fabric', quilt: 'Quilt', forge: 'Forge', neoforge: 'NeoForge', optifine: 'OptiFine' };
const SITE_URL = 'https://rubix-lr.samp.date/'; // сайт лаунчера: кнопка «Скачать» в Discord
// Картинка берётся из «Rich Presence → Art Assets» приложения (ключ logo); кнопка видна другим людям в твоём профиле
const baseActivity = (extra) => {
  return { assets: { large_image: 'logo', large_text: `RUBIX Launcher ${app.getVersion()}` }, buttons: [{ label: 'Скачать RUBIX', url: SITE_URL }], ...extra };
};
const rpcIdle = () => rpc.set(baseActivity({ details: 'В лаунчере', timestamps: { start: Date.now() } }));
const rpcLabel = (r) => (r.inst ? r.name : r.mc) + (LOADER_TITLE[r.loader] ? ` · ${LOADER_TITLE[r.loader]}` : '') + (r.inst ? ` (${r.mc})` : '');
// «Fabric 1.21.1», «Minecraft 1.20.4», «Моя сборка · Fabric 1.20.1»
const rpcPlay = (r) => { const v = `${LOADER_TITLE[r.loader] ? LOADER_TITLE[r.loader] + ' ' : r.inst ? '' : 'Minecraft '}${r.mc}`; return r.inst ? `${r.name} · ${v}` : v; };

const { getJSON, download, pool } = net;
const exists = (p) => fs.existsSync(p);
const safeJoin = (base, rel) => {
  const full = path.resolve(base, rel);
  if (!full.startsWith(path.resolve(base) + path.sep)) throw new Error('Небезопасный путь в архиве: ' + rel);
  return full;
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9а-я]+/gi, '-').replace(/^-|-$/g, '') || 'pack';

// ───────────────────────── Окно загрузки при запуске ─────────────────────────
// Небольшое окошко с логотипом и полосой прогресса в цвете выбранной темы.
let splash = null;
let splashShownAt = 0;
function createSplash() {
  try {
    const c = themes.accentFor(settings.theme);
    splash = new BrowserWindow({
      width: 448, height: 288, frame: false, transparent: true, resizable: false, center: true,
      alwaysOnTop: true, show: false, skipTaskbar: true, backgroundColor: '#00000000', hasShadow: false,
      icon: path.join(__dirname, 'assets', 'logo.png'),
      webPreferences: { contextIsolation: true, nodeIntegration: false },
    });
    splash.loadFile(path.join(__dirname, 'src', 'splash.html'), { query: { c: c.hex.slice(1), h: String(Math.round(c.hue)), v: app.getVersion(), low: settings.lowEnd ? '1' : '0' } });
    splash.once('ready-to-show', () => { if (splash && !splash.isDestroyed()) { splash.show(); splashShownAt = Date.now(); } });
    splash.on('closed', () => { splash = null; });
  } catch (e) { splash = null; }
}
function splashStep(pct, text) {
  if (splash && !splash.isDestroyed()) splash.webContents.executeJavaScript(`window.setProgress && setProgress(${pct}, ${JSON.stringify(text)})`).catch(() => {});
}
function closeSplash() {
  if (!splash) return;
  const wait = Math.max(0, 1500 - (Date.now() - splashShownAt)); // чтобы окно не мигало, а успевало прочитаться
  setTimeout(() => { if (splash && !splash.isDestroyed()) splash.close(); }, wait);
}

// ───────────────────────── Окно ─────────────────────────
let bootShowMain = null;
ipcMain.handle('boot:step', (_e, pct, text) => { splashStep(Math.max(0, Math.min(99, Number(pct) || 0)), String(text || '')); });
ipcMain.handle('boot:ready', () => { if (bootShowMain) bootShowMain(); });
function createWindow() {
  createSplash();
  splashStep(12, 'Запуск лаунчера…');
  win = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 1040,
    minHeight: 640,
    frame: false,
    show: false,
    backgroundColor: '#0d0709',
    title: APP_NAME,
    icon: path.join(__dirname, 'assets', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  let shown = false;
  const showMain = () => {
    if (shown || !win || win.isDestroyed()) return;
    shown = true;
    splashStep(100, 'Готово');
    setTimeout(() => { if (win && !win.isDestroyed()) win.show(); closeSplash(); }, 350);
  };
  bootShowMain = showMain;
  win.webContents.on('did-start-loading', () => splashStep(30, 'Загружаю интерфейс…'));
  win.webContents.on('did-finish-load', () => splashStep(48, 'Загружаю настройки…'));
  // Окно покажем только когда сам интерфейс скажет «всё загружено» (boot:ready): иначе пользователь
  // увидит полупустой лаунчер, пока подтягиваются версии и аккаунт.
  setTimeout(showMain, 25000); // запасной вариант: если интерфейс завис или нет сети
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.on('maximize', () => send('win:maximized', true));
  win.on('unmaximize', () => send('win:maximized', false));
}
app.whenReady().then(() => {
  createWindow();
  initUpdater();
  if (updater) {
    setTimeout(() => runUpdateCheck(), 5000);
    setInterval(() => { runUpdateCheck(); }, 60 * 60 * 1000); // раз в час
  }
  rpcIdle();
  rpcApply();
});
app.on('before-quit', () => rpc.stop());
app.on('window-all-closed', () => app.quit());

ipcMain.handle('win:minimize', () => win.minimize());
ipcMain.handle('win:maximize', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.handle('win:close', () => win.close());
ipcMain.handle('shell:openFolder', (_e, which) => {
  const p = which === 'root' ? ROOT : which === 'instances' ? INSTANCES : which === 'profiles' ? PROFILES : ROOT;
  fs.mkdirSync(p, { recursive: true });
  return shell.openPath(p);
});
// Папка игры выбранной версии: mods / resourcepacks / shaderpacks / saves
const OPEN_SUB = { optifine: 'mods', mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks', datapack: 'saves', map: 'saves' };
ipcMain.handle('shell:openGameFolder', (_e, { dest, type }) => {
  try {
    if (type === 'modpack') { fs.mkdirSync(INSTANCES, { recursive: true }); return shell.openPath(INSTANCES); }
    const dir = path.join(useGameDir(dest), OPEN_SUB[type] || '');
    fs.mkdirSync(dir, { recursive: true });
    return shell.openPath(dir);
  } catch (e) {
    return String(e.message || e);
  }
});
ipcMain.handle('dl:pause', (_e, v) => net.ctl.pause(v));
ipcMain.handle('dl:cancel', () => net.ctl.cancel());
ipcMain.handle('shell:openUrl', (_e, url) => {
  if (/^https:\/\//.test(url)) shell.openExternal(url);
});
ipcMain.handle('app:info', () => ({
  name: APP_NAME,
  version: app.getVersion(),
  electron: process.versions.electron,
  root: ROOT,
}));

// ───────────────────────── Настройки (IPC) ─────────────────────────
const pubAcc = (a) => ({ id: accId(a), type: a.type || 'microsoft', name: a.name, uuid: a.uuid });
ipcMain.handle('settings:get', () => ({ ...settings, discordReady: !!discordId(), account: settings.account ? { type: settings.account.type || 'microsoft', name: settings.account.name, uuid: settings.account.uuid } : null, accounts: (settings.accounts || []).map(pubAcc) }));
ipcMain.handle('settings:set', (_e, patch) => {
  const allowed = ['theme', 'font', 'radius', 'lowEnd', 'setupDone', 'ram', 'javaPath', 'curseforgeKey', 'minimizeOnLaunch', 'showSnapshots', 'selection', 'gpu', 'jvmArgs', 'optimizedGC', 'autoJvm', 'bgDim', 'bgBlur', 'winter', 'winterBg', 'snow', 'discordRpc', 'discordClientId', 'pins', 'instSort'];
  for (const k of allowed) if (k in patch) settings[k] = patch[k];
  saveSettings();
  rpcApply();
  return true;
});

// ───────────────────────── Свой фон лаунчера ─────────────────────────
const BG_FILE = path.join(ROOT, 'background.jpg');
function bgDataUrl() {
  if (!settings.bgImage || !exists(BG_FILE)) return null;
  try { return 'data:image/jpeg;base64,' + fs.readFileSync(BG_FILE).toString('base64'); } catch (e) { return null; }
}
ipcMain.handle('bg:get', () => bgDataUrl());
ipcMain.handle('bg:pick', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Выбери картинку для фона', filters: [{ name: 'Картинки', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return { ok: false, cancelled: true };
  try {
    let img = nativeImage.createFromPath(r.filePaths[0]);
    if (img.isEmpty()) throw new Error('Не удалось прочитать картинку');
    const { width, height } = img.getSize();
    const k = Math.min(1, 2560 / width, 1440 / height); // больше экрана не нужно: файл остаётся лёгким
    if (k < 1) img = img.resize({ width: Math.round(width * k), height: Math.round(height * k), quality: 'best' });
    fs.mkdirSync(ROOT, { recursive: true });
    fs.writeFileSync(BG_FILE, img.toJPEG(90));
    settings.bgImage = true;
    saveSettings();
    return { ok: true, url: bgDataUrl() };
  } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('bg:clear', () => {
  try { if (exists(BG_FILE)) fs.unlinkSync(BG_FILE); } catch (e) { /* не страшно */ }
  settings.bgImage = false;
  saveSettings();
  return true;
});

// ───────────────────────── Зимний фон ─────────────────────────
// Фото скачивается один раз в папку данных и дальше работает без интернета.
// Если файл assets/winter-bg.jpg лежит рядом с лаунчером, берётся он.
const WINTER_FILE = path.join(ROOT, 'winter-bg.jpg');
const WINTER_URL = 'https://images.unsplash.com/photo-1550007784-b9b3f101e348?fm=jpg&q=80&w=2560&h=1440&fit=crop&crop=entropy';
function winterRead() {
  for (const f of [WINTER_FILE, path.join(__dirname, 'assets', 'winter-bg.jpg')]) {
    try { if (exists(f) && fs.statSync(f).size > 20000) return 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64'); } catch (e) { /* дальше */ }
  }
  return null;
}
ipcMain.handle('bg:winter', async () => {
  const have = winterRead();
  if (have) return have;
  try {
    fs.mkdirSync(ROOT, { recursive: true });
    await net.download(WINTER_URL, WINTER_FILE, { retries: 2 });
    const got = winterRead();
    if (!got) { try { fs.unlinkSync(WINTER_FILE); } catch (e) { /* не страшно */ } }
    return got;
  } catch (e) { try { fs.unlinkSync(WINTER_FILE); } catch (e2) { /* не страшно */ } return null; }
});

// ───────────────────────── Версии ─────────────────────────
let manifestCache = null;
async function getManifest() {
  if (!manifestCache) manifestCache = await getJSON(MANIFEST_URL);
  return manifestCache;
}
ipcMain.handle('versions:list', async () => {
  const m = await getManifest();
  return {
    latest: m.latest,
    versions: m.versions.map((v) => ({ id: v.id, type: v.type, releaseTime: v.releaseTime })),
  };
});

async function getVersionJson(mc) {
  if (!vjsonCache[mc]) {
    try {
      const m = await getManifest();
      const entry = m.versions.find((v) => v.id === mc);
      if (!entry) throw new Error('Версия не найдена: ' + mc);
      vjsonCache[mc] = { entry, json: await getJSON(entry.url) };
    } catch (e) {
      // оффлайн: берём локальный json, если версия уже скачивалась
      const f = path.join(ROOT, 'versions', mc, `${mc}.json`);
      if (!exists(f)) throw e;
      const json = JSON.parse(fs.readFileSync(f, 'utf8'));
      vjsonCache[mc] = { entry: { id: mc, type: json.type || 'release' }, json };
    }
  }
  return vjsonCache[mc];
}
const vjsonCache = {};
ipcMain.handle('loaders:games', async () => {
  try {
    const games = await loaders.supportedGames();
    try { games.optifine = await optifine.mcVersions(); } catch (e) { games.optifine = []; } // нет данных — не прячем версии
    return { ok: true, games };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('sys:info', async () => ({ totalMemMB: Math.round(os.totalmem() / 1048576), gpus: await gpu.listGpus() }));

// ───────────────────────── Сборки (instances) ─────────────────────────
function listInstances() {
  const out = [];
  for (const id of fs.readdirSync(INSTANCES)) {
    const f = path.join(INSTANCES, id, 'instance.json');
    if (exists(f)) {
      try {
        out.push(JSON.parse(fs.readFileSync(f, 'utf8')));
      } catch {}
    }
  }
  return out;
}
ipcMain.handle('instances:list', () => listInstances());
// Дописывает в instance.json то, что известно о проекте (описание, иконка, ссылка) для окна «О сборке»
function annotateInst(inst, meta) {
  if (!inst || !meta) return inst;
  const f = path.join(INSTANCES, inst.id, 'instance.json');
  try {
    const cur = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const k of ['description', 'icon', 'url', 'author', 'source']) if (meta[k] && !cur[k]) cur[k] = String(meta[k]).slice(0, 2000);
    fs.writeFileSync(f, JSON.stringify(cur, null, 2));
    Object.assign(inst, { description: cur.description, icon: cur.icon, url: cur.url, author: cur.author, source: cur.source });
  } catch (e) { /* описание не критично */ }
  return inst;
}
// Для сборок, поставленных до 1.1.1 описания нет: один раз ищем его на Modrinth по названию
async function fillDescription(inst) {
  if (inst.description || inst.descTried || inst.forgeOptifine) return inst;
  const f = path.join(INSTANCES, inst.id, 'instance.json');
  try {
    const p = new URLSearchParams({ query: inst.name, facets: JSON.stringify([['project_type:modpack']]), limit: '5' });
    const r = await getJSON(`${MR}/search?${p}`);
    const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9а-я]+/gi, '');
    const hit = (r.hits || []).find((h) => norm(h.title) === norm(inst.name));
    const cur = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (hit) Object.assign(cur, { description: hit.description, icon: cur.icon || hit.icon_url, url: `https://modrinth.com/modpack/${hit.slug}`, author: hit.author, source: 'modrinth' });
    else cur.descTried = true;
    fs.writeFileSync(f, JSON.stringify(cur, null, 2));
    return cur;
  } catch (e) { return inst; }
}
ipcMain.handle('instances:info', async (_e, id) => {
  try {
    let inst = JSON.parse(fs.readFileSync(path.join(INSTANCES, id, 'instance.json'), 'utf8'));
    inst = await fillDescription(inst);
    const dir = path.join(INSTANCES, id);
    const st = loadStats()['i:' + id] || {};
    const count = (sub) => { try { return fs.readdirSync(path.join(dir, sub)).length; } catch { return 0; } };
    return { ok: true, info: { id, name: inst.name, mc: inst.mc, loader: inst.loader, loaderVersion: inst.loaderVersion || '', description: inst.description || '', icon: inst.icon || '', url: inst.url || '', author: inst.author || '', source: inst.source || '',
      forgeOptifine: !!inst.forgeOptifine, mods: countMods(dir), resourcepacks: count('resourcepacks'), shaders: count('shaderpacks'), worlds: count('saves'), playMs: st.ms || 0, missing: (inst.missing || []).length, ram: inst.ram || 0 } };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
// «Forge + OptiFine»: готовая сборка с подходящим Forge и OptiFine в папке модов.
// Forge доустанавливается при первом запуске, как у обычного профиля Forge.
ipcMain.handle('instances:forgeOptifine', async (_e, { mc }) => {
  let dir = null;
  try {
    const have = listInstances().find((i) => i.forgeOptifine && i.mc === mc);
    if (have) return { ok: true, instance: have, existed: true };
    needSpace(0.6 * GB);
    const tracker = net.createTracker((p) => send('install:progress', p));
    tracker.setStage('Подбираю версии Forge и OptiFine', { indeterminate: true });
    const forgeVer = await loaders.resolveForge(mc);
    const build = await optifine.pickBuild(mc);
    const id = slug(`forge-optifine-${mc}`) + '-' + Date.now().toString(36);
    dir = path.join(INSTANCES, id);
    fs.mkdirSync(path.join(dir, 'mods'), { recursive: true });
    tracker.setStage('Скачиваю OptiFine ' + optifine.verOf(build.file));
    const dl = await optifine.resolveDownload(build.file);
    await web.downloadFile(dl.url, path.join(dir, 'mods'), { referer: dl.referer, tracker, pickName: () => build.file.replace(/^preview_/i, '') });
    const inst = { id, name: `Forge + OptiFine ${mc}`, mc, loader: 'forge', loaderVersion: forgeVer, forgeOptifine: true, description: `Готовая сборка: Forge ${forgeVer} и OptiFine ${optifine.verOf(build.file)} для Minecraft ${mc}. Подходит для игры с шейдерами и оптимизацией без ручной установки. Моды Forge можно добавлять в папку mods.`, jvmArgs: autoJvmArgs({ mc, loader: 'forge', mods: 1 }), ram: autoRamMb(60) };
    fs.writeFileSync(path.join(dir, 'instance.json'), JSON.stringify(inst, null, 2));
    return { ok: true, instance: inst };
  } catch (e) {
    if (dir) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (x) { /* не страшно */ } }
    if (e.cancelled || net.ctl.cancelled) return { ok: false, cancelled: true, error: 'Загрузка отменена' };
    return failOf(e);
  }
});

// ───────────────────────── Установленные версии ─────────────────────────
// Счётчики наигранного времени и последнего запуска: .rubix/stats.json
const STATS_FILE = path.join(ROOT, 'stats.json');
const loadStats = () => { try { return JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')); } catch { return {}; } };
const saveStats = (st) => { try { fs.writeFileSync(STATS_FILE, JSON.stringify(st)); } catch {} };
const statKey = (sel) => (sel && sel.kind === 'instance' ? 'i:' + sel.id : `${sel && loaders.LOADERS.includes(sel.kind) ? sel.kind : 'vanilla'}-${sel && sel.mc}`);

function lastPlayedOf(dir) {
  for (const f of ['logs/latest.log', 'logs/debug.log']) {
    try { return fs.statSync(path.join(dir, f)).mtimeMs; } catch {}
  }
  return 0;
}
function modsCount(dir) {
  try { return fs.readdirSync(path.join(dir, 'mods')).filter((f) => /\.jar$/i.test(f)).length; } catch { return 0; }
}
async function dirSize(p) {
  let list;
  try { list = await fs.promises.readdir(p, { withFileTypes: true }); } catch { return 0; }
  let total = 0;
  await Promise.all(list.map(async (e) => {
    const f = path.join(p, e.name);
    if (e.isDirectory()) total += await dirSize(f);
    else if (e.isFile()) { try { total += (await fs.promises.stat(f)).size; } catch {} }
  }));
  return total;
}

// ── Свободное место: проверяем до скачивания, чтобы не получить битую установку ──
const GB = 1073741824;
const SPACE_RESERVE = 300 * 1024 * 1024; // запас, который оставляем диску
function freeSpace() {
  try { const st = fs.statfsSync(ROOT); return Number(st.bavail) * Number(st.bsize); } catch { return null; }
}
const fmtSize = (n) => (n >= GB ? (n / GB).toFixed(1).replace('.', ',') + ' ГБ' : Math.max(1, Math.round(n / 1048576)) + ' МБ');
function needSpace(need) {
  if (!need) return;
  const free = freeSpace();
  if (free == null || free >= need + SPACE_RESERVE) return;
  const e = new Error(`Не хватает места на диске: нужно около ${fmtSize(need)}, свободно ${fmtSize(free)}.`);
  e.noSpace = { need, free };
  throw e;
}
const failOf = (e) => ({ ok: false, error: String(e && e.message ? e.message : e), ...(e && e.noSpace ? { noSpace: e.noSpace } : {}) });

// ── Архив миров: потоковая запись zip без внешних библиотек (миры бывают на гигабайты) ──
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crcUpdate(crc, buf) { let c = crc ^ 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dosStamp(d) {
  const y = Math.max(1980, d.getFullYear());
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
async function listFilesDeep(base, rel = '') {
  const out = [];
  let list = [];
  try { list = await fs.promises.readdir(path.join(base, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of list) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...(await listFilesDeep(base, r)));
    else if (e.isFile() && e.name !== 'session.lock') {
      try { out.push({ abs: path.join(base, r), name: r, size: (await fs.promises.stat(path.join(base, r))).size }); } catch {}
    }
  }
  return out;
}
async function writeZip(outPath, files, prefix) {
  if (files.length > 65000) throw new Error('В мирах слишком много файлов для одного zip-архива.');
  const ws = fs.createWriteStream(outPath);
  let offset = 0;
  const raw = (buf) => new Promise((res, rej) => { offset += buf.length; ws.write(buf, (e) => (e ? rej(e) : res())); });
  const sink = new Writable({ write(chunk, _enc, cb) { offset += chunk.length; if (ws.write(chunk)) cb(); else ws.once('drain', cb); } });
  const central = [];
  try {
    for (const f of files) {
      if (f.size >= 0xFFFFFFFF) throw new Error(`Файл «${f.name}» больше 4 ГБ, такой не поместится в zip.`);
      const nameBuf = Buffer.from(prefix + '/' + f.name, 'utf8');
      const st = await fs.promises.stat(f.abs);
      const { time, date } = dosStamp(st.mtime);
      const localAt = offset;
      const lh = Buffer.alloc(30);
      lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0808, 6); lh.writeUInt16LE(8, 8);
      lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt16LE(nameBuf.length, 26);
      await raw(Buffer.concat([lh, nameBuf]));
      let crc = 0, usize = 0, csize = 0;
      const counter = new Transform({ transform(chunk, _e, cb) { crc = crcUpdate(crc, chunk); usize += chunk.length; cb(null, chunk); } });
      const meter = new Transform({ transform(chunk, _e, cb) { csize += chunk.length; cb(null, chunk); } });
      await pipeline(fs.createReadStream(f.abs), counter, zlib.createDeflateRaw({ level: 3 }), meter, sink, { end: false });
      const dd = Buffer.alloc(16);
      dd.writeUInt32LE(0x08074b50, 0); dd.writeUInt32LE(crc, 4); dd.writeUInt32LE(csize, 8); dd.writeUInt32LE(usize, 12);
      await raw(dd);
      const ch = Buffer.alloc(46);
      ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0808, 8); ch.writeUInt16LE(8, 10);
      ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(csize, 20); ch.writeUInt32LE(usize, 24);
      ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(localAt, 42);
      central.push(Buffer.concat([ch, nameBuf]));
    }
    if (offset >= 0xFFFFFFFF) throw new Error('Архив получился больше 4 ГБ, в zip такой не записать.');
    const cdStart = offset;
    const cd = Buffer.concat(central);
    await raw(cd);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10);
    end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(cdStart, 16);
    await raw(end);
    await new Promise((res, rej) => { ws.end((e) => (e ? rej(e) : res())); });
  } catch (e) {
    ws.destroy();
    try { fs.unlinkSync(outPath); } catch {}
    throw e;
  }
}
function kindOfVersion(id, json) {
  if (/^fabric-loader-/i.test(id)) return 'fabric';
  if (/^quilt-loader-/i.test(id)) return 'quilt';
  if (/optifine/i.test(id)) return 'optifine';
  if (/^neoforge-/i.test(id)) return 'neoforge';
  if (/forge/i.test(id)) return 'forge';
  return json && json.inheritsFrom ? null : 'vanilla';
}
// Всё, что уже скачано в .rubix/versions: Vanilla, Fabric, Quilt, Forge, NeoForge, OptiFine
function scanInstalled() {
  const dir = path.join(ROOT, 'versions');
  const map = new Map();
  let names = [];
  try { names = fs.readdirSync(dir); } catch {}
  for (const id of names) {
    try {
      const f = path.join(dir, id, `${id}.json`);
      if (!exists(f)) continue;
      const json = JSON.parse(fs.readFileSync(f, 'utf8'));
      const kind = kindOfVersion(id, json);
      if (!kind) continue;
      if (kind === 'vanilla' && !exists(path.join(dir, id, `${id}.jar`))) continue; // json без игры — не установлена
      if ((kind === 'forge' || kind === 'neoforge') && !exists(path.join(dir, id, '.rubix-ok'))) continue; // установщик не доработал
      const mc = kind === 'vanilla' ? id : json.inheritsFrom || (id.match(/(\d+\.\d+(?:\.\d+)?)/) || [])[1];
      if (!mc || !SAFE.test(mc)) continue;
      const key = `${kind}-${mc}`;
      const at = fs.statSync(f).mtimeMs;
      const cur = map.get(key) || { kind, mc, key, ids: [], installedAt: 0 };
      cur.ids.push(id);
      cur.installedAt = Math.max(cur.installedAt, at);
      map.set(key, cur);
    } catch {}
  }
  return [...map.values()];
}
ipcMain.handle('versions:installed', () => {
  const st = loadStats();
  const versions = scanInstalled().map((v) => {
    const pdir = path.join(PROFILES, v.key);
    const s = st[v.key] || {};
    return { kind: v.kind, mc: v.mc, installedAt: v.installedAt, lastPlayed: Math.max(lastPlayedOf(pdir), s.last || 0), playMs: s.ms || 0, mods: modsCount(pdir) };
  });
  const instances = {};
  for (const i of listInstances()) {
    const idir = path.join(INSTANCES, i.id);
    const s = st['i:' + i.id] || {};
    let at = 0;
    try { at = fs.statSync(path.join(idir, 'instance.json')).mtimeMs; } catch {}
    instances[i.id] = { installedAt: at, lastPlayed: Math.max(lastPlayedOf(idir), s.last || 0), playMs: s.ms || 0, mods: modsCount(idir) };
  }
  return { versions, instances };
});
// Размер на диске считается отдельно (миры бывают тяжёлыми), список при этом открывается сразу
ipcMain.handle('versions:sizes', async () => {
  const out = {};
  const jobs = scanInstalled().map(async (v) => {
    const parts = await Promise.all([...v.ids.map((id) => dirSize(path.join(ROOT, 'versions', id))), dirSize(path.join(PROFILES, v.key))]);
    out[v.key] = parts.reduce((a, b) => a + b, 0);
  });
  for (const i of listInstances()) jobs.push(dirSize(path.join(INSTANCES, i.id)).then((n) => { out['i:' + i.id] = n; }));
  await Promise.all(jobs);
  return out;
});
// Свободное место на диске, где лежит папка лаунчера (для предупреждения на главной)
ipcMain.handle('disk:info', () => {
  try {
    const st = fs.statfsSync(ROOT);
    return { free: Number(st.bavail) * Number(st.bsize), total: Number(st.blocks) * Number(st.bsize) };
  } catch { return null; }
});
ipcMain.handle('versions:openFolder', (_e, sel) => {
  try {
    const dir = gameDir(sel);
    if (!dir.startsWith(PROFILES) && !dir.startsWith(INSTANCES)) return 'Некорректный путь';
    fs.mkdirSync(dir, { recursive: true });
    return shell.openPath(dir);
  } catch (e) { return String(e.message || e); }
});
// Бэкап миров: saves выбранной версии или сборки → .rubix/backups/<версия>-<дата>.zip
ipcMain.handle('versions:backupWorlds', async (_e, sel) => {
  try {
    if (proc) throw new Error('Сначала закрой игру: пока она запущена, миры меняются и копия может получиться неполной.');
    const dir = path.join(gameDir(sel), 'saves');
    const files = await listFilesDeep(dir);
    if (!files.length) throw new Error('У этой версии пока нет миров.');
    const size = files.reduce((a, f) => a + f.size, 0);
    needSpace(size);
    const worlds = new Set(files.map((f) => f.name.split('/')[0]).filter((n) => files.some((f) => f.name.startsWith(n + '/')))).size;
    const label = (sel.kind === 'instance' ? sel.id : `${loaders.LOADERS.includes(sel.kind) ? sel.kind : 'vanilla'}-${sel.mc}`).replace(/[^\w.\-+]+/g, '_');
    const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}`;
    const outDir = path.join(ROOT, 'backups');
    fs.mkdirSync(outDir, { recursive: true });
    let out = path.join(outDir, `${label}-${stamp}.zip`), n = 2;
    while (exists(out)) out = path.join(outDir, `${label}-${stamp}-${n++}.zip`);
    await writeZip(out, files, 'saves');
    return { ok: true, file: out, name: path.basename(out), worlds: worlds || 1, size: fs.statSync(out).size };
  } catch (e) { return failOf(e); }
});
const KIND_NAME = { vanilla: 'Vanilla', fabric: 'Fabric', quilt: 'Quilt', forge: 'Forge', neoforge: 'NeoForge', optifine: 'OptiFine' };
ipcMain.handle('versions:delete', (_e, { kind, mc, withData }) => {
  try {
    if (proc) throw new Error('Сначала закрой игру');
    if (!SAFE.test(String(mc)) || !KIND_NAME[kind]) throw new Error('Некорректная версия');
    const all = scanInstalled();
    const me = all.find((v) => v.kind === kind && v.mc === mc);
    if (!me) throw new Error('Версия не найдена');
    if (kind === 'vanilla') {
      const dep = all.filter((v) => v.kind !== 'vanilla' && v.mc === mc);
      if (dep.length) throw new Error(`Поверх неё стоят: ${dep.map((d) => KIND_NAME[d.kind]).join(', ')}. Сначала удали их.`);
    }
    for (const id of me.ids) fs.rmSync(path.join(ROOT, 'versions', id), { recursive: true, force: true });
    if (withData) {
      fs.rmSync(path.join(PROFILES, me.key), { recursive: true, force: true });
      const st = loadStats(); delete st[me.key]; saveStats(st);
    }
    return { ok: true };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('instances:delete', (_e, id) => {
  try {
    if (proc) throw new Error('Сначала закрой игру');
    if (!SAFE.test(String(id))) throw new Error('Некорректная сборка');
    fs.rmSync(path.join(INSTANCES, id), { recursive: true, force: true });
    const st = loadStats(); delete st['i:' + id]; saveStats(st);
    return { ok: true };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('instances:duplicate', async (_e, id) => {
  try {
    if (!SAFE.test(String(id))) throw new Error('Некорректная сборка');
    const src = path.join(INSTANCES, id);
    const inst = JSON.parse(fs.readFileSync(path.join(src, 'instance.json'), 'utf8'));
    let nid = `${id}-copy`, n = 2;
    while (exists(path.join(INSTANCES, nid))) nid = `${id}-copy${n++}`;
    const dest = path.join(INSTANCES, nid);
    needSpace(await dirSize(src));
    await fs.promises.cp(src, dest, { recursive: true });
    fs.writeFileSync(path.join(dest, 'instance.json'), JSON.stringify({ ...inst, id: nid, name: `${inst.name} (копия)` }, null, 2));
    return { ok: true, id: nid };
  } catch (e) { return failOf(e); }
});

const SAFE = /^[\w.\-+ ]+$/;
function gameDir(sel) {
  if (sel && sel.kind === 'instance') {
    if (!SAFE.test(String(sel.id))) throw new Error('Некорректная сборка');
    return path.join(INSTANCES, sel.id);
  }
  if (!sel || !sel.mc) return ROOT;
  const kind = loaders.LOADERS.includes(sel.kind) ? sel.kind : 'vanilla';
  if (!SAFE.test(String(sel.mc))) throw new Error('Некорректная версия');
  return path.join(PROFILES, `${kind}-${sel.mc}`);
}
// Всё, что раньше лежало в общей папке, переезжает в профиль той версии, которую открыли первой
const LEGACY = ['mods', 'resourcepacks', 'shaderpacks', 'saves', 'config', 'screenshots', 'options.txt', 'optionsof.txt', 'servers.dat'];
function prepareGameDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const marker = path.join(ROOT, '.profiles-migrated');
  if (dir !== ROOT && dir.startsWith(PROFILES) && !exists(marker)) {
    for (const n of LEGACY) {
      const from = path.join(ROOT, n), to = path.join(dir, n);
      if (exists(from) && !exists(to)) { try { fs.renameSync(from, to); } catch (e) { console.warn('migrate', n, e.message); } }
    }
    fs.writeFileSync(marker, path.basename(dir));
  }
  return dir;
}
const useGameDir = (sel) => prepareGameDir(gameDir(sel));
function resolveSelection(sel) {
  if (sel.kind === 'instance') {
    const inst = JSON.parse(fs.readFileSync(path.join(INSTANCES, sel.id, 'instance.json'), 'utf8'));
    return { mc: inst.mc, loader: inst.loader, loaderVersion: inst.loaderVersion, dir: path.join(INSTANCES, inst.id), name: inst.name, inst: true, jvmArgs: inst.jvmArgs, ram: inst.ram };
  }
  return { mc: sel.mc, loader: loaders.LOADERS.includes(sel.kind) ? sel.kind : 'vanilla', dir: gameDir(sel), name: sel.mc };
}
const javaExeFor = (javaw) => {
  const j = javaw.replace(/javaw\.exe$/i, 'java.exe');
  return exists(j) ? j : javaw;
};

// ───────────────────────── Java (как у официального лаунчера) ─────────────────────────
async function ensureJava(vjson, tracker) {
  if (settings.javaPath && exists(settings.javaPath)) return settings.javaPath;
  const comp = (vjson.javaVersion && vjson.javaVersion.component) || 'jre-legacy';
  const all = await getJSON(JAVA_ALL);
  const plat = { x64: 'windows-x64', arm64: 'windows-arm64', ia32: 'windows-x86' }[process.arch] || 'windows-x64';
  const list = (all[plat] && all[plat][comp] && all[plat][comp].length ? all[plat][comp] : all['windows-x64'][comp]) || [];
  if (!list.length) throw new Error('Не нашёл Java-рантайм ' + comp);
  const dir = path.join(ROOT, 'runtime', comp);
  const marker = path.join(dir, '.ok-' + list[0].version.name);
  if (!exists(marker)) {
    const manifest = await getJSON(list[0].manifest.url);
    tracker.setStage(`Скачиваю Java (${comp})`);
    const jobs = Object.entries(manifest.files)
      .filter(([, f]) => f.type === 'file' && f.downloads && f.downloads.raw)
      .map(([rel, f]) => ({ url: f.downloads.raw.url, dest: safeJoin(dir, rel), sha1: f.downloads.raw.sha1, size: f.downloads.raw.size }));
    await net.runJobs(jobs, tracker, 24);
    fs.writeFileSync(marker, '');
  }
  return path.join(dir, 'bin', 'javaw.exe');
}

// ───────────────────────── Авторизация Microsoft ─────────────────────────
function makeAuth() {
  if (AZURE_CLIENT_ID) return new Auth({ client_id: AZURE_CLIENT_ID, redirect: AZURE_REDIRECT, prompt: 'select_account' });
  return new Auth('select_account');
}
// Сессии Microsoft по аккаунтам: { mc, at }. Обновление входа — это запрос к серверам Mojang с ограничением частоты (ошибка 429),
// поэтому: сессия кэшируется на час, одновременные обновления сливаются в одно, а после неудачи фоновые попытки ставятся на паузу.
const msSessions = new Map();
const msCooldown = new Map(); // id → до какого времени не пробуем обновлять в фоне
const msInflight = new Map(); // id → уже идущее обновление
let msRateLimited = 0;        // когда последний раз получили 429

async function loginInteractive() {
  const xbox = await makeAuth().launch('electron');
  return finishLogin(xbox);
}
async function finishLogin(xbox, { background = false } = {}) {
  const mc = await xbox.getMinecraft();
  const m = mc.mclc();
  const rec = { type: 'microsoft', refresh: xbox.save(), name: m.name, uuid: m.uuid };
  const rid = accId(rec);
  const list = settings.accounts || [];
  if (background && settings.account && accId(settings.account) !== rid && list.some((x) => accId(x) === rid)) {
    // пока шло фоновое обновление, пользователь переключился на другой аккаунт: обновляем только запись в списке
    list[list.findIndex((x) => accId(x) === rid)] = rec;
  } else settings.account = rec;
  saveSettings();
  msSessions.set(rid, { mc: m, at: Date.now() });
  msCooldown.delete(rid);
  return m;
}
// Без окна входа: только сессия в памяти или refresh-токен. Нужен для фоновой синхронизации скина.
const isEly = () => !!(settings.account && settings.account.type === 'elyby');
const isOffline = () => !!(settings.account && settings.account.type === 'offline');
// Офлайн-аккаунт: только ник, без проверки на серверах. UUID считается так же, как у серверов и других лаунчеров
// (UUID v3 от строки «OfflinePlayer:ник»), поэтому миры и инвентарь на офлайн-серверах не теряются.
const OFFLINE_NAME = /^[A-Za-z0-9_]{3,16}$/;
function offlineUuid(name) {
  const h = require('crypto').createHash('md5').update('OfflinePlayer:' + name, 'utf8').digest();
  h[6] = (h[6] & 0x0f) | 0x30;
  h[8] = (h[8] & 0x3f) | 0x80;
  return h.toString('hex');
}
function getOfflineAuth() {
  const acc = settings.account;
  const rnd = () => require('crypto').randomUUID().replace(/-/g, '');
  return { access_token: rnd(), client_token: rnd(), uuid: acc.uuid || offlineUuid(acc.name), name: acc.name, user_properties: '{}', meta: { type: 'mojang', demo: false } };
}
ipcMain.handle('auth:offline', (_e, { name } = {}) => {
  name = String(name || '').trim();
  if (!OFFLINE_NAME.test(name)) return { ok: false, error: 'Ник: от 3 до 16 символов, только латинские буквы, цифры и _.' };
  settings.account = { type: 'offline', name, uuid: offlineUuid(name) };
  saveSettings();
  return { ok: true, account: { type: 'offline', name, uuid: settings.account.uuid } };
});
async function getMcSilent({ force = false } = {}) {
  if (isEly() || isOffline() || !settings.account) return null;
  const id = accId(settings.account);
  const cached = msSessions.get(id);
  if (cached && Date.now() - cached.at < 60 * 60 * 1000) return cached.mc;
  const refresh = settings.account.refresh;
  if (!refresh) return null;
  if (!force && (msCooldown.get(id) || 0) > Date.now()) return null; // недавно не вышло: фоновые задачи не долбят сервер
  if (msInflight.has(id)) return msInflight.get(id);
  const p = (async () => {
    try {
      return await finishLogin(await makeAuth().refresh(refresh), { background: true });
    } catch (e) {
      const status = e && e.response && e.response.status;
      if (status === 429) msRateLimited = Date.now();
      msCooldown.set(id, Date.now() + (status === 429 ? 5 * 60 * 1000 : 60 * 1000));
      console.warn('refresh failed', status || (e && e.ts) || e);
      return null;
    } finally { msInflight.delete(id); }
  })();
  msInflight.set(id, p);
  return p;
}
async function getMc() {
  if (isEly() || isOffline()) throw new Error('Для этого действия нужен лицензионный аккаунт Microsoft.');
  const startedAt = Date.now();
  const m = await getMcSilent({ force: true }); // запуск игры — явное действие, пауза его не касается
  if (m) return m;
  // сервер Mojang ограничил число входов: окно входа тут не поможет (оно упрётся в тот же лимит), просим подождать
  if (msRateLimited >= startedAt) throw new Error('Серверы Mojang временно ограничили число входов (ошибка 429). Подожди несколько минут и запусти игру снова.');
  return loginInteractive();
}
ipcMain.handle('auth:login', async () => {
  try {
    await loginInteractive();
    return { ok: true, account: { type: 'microsoft', name: settings.account.name, uuid: settings.account.uuid } };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});
// Убирает аккаунт из списка (у Ely.by ещё и гасит токен). Если он был активным, лаунчер остаётся без аккаунта.
function removeAccount(id) {
  const list = settings.accounts || [];
  const i = list.findIndex((x) => accId(x) === id);
  if (i < 0) return false;
  const a = list[i];
  if (a.type === 'elyby' && a.ely) elyPost('/auth/invalidate', { accessToken: a.ely.accessToken, clientToken: a.ely.clientToken }).catch(() => {});
  list.splice(i, 1);
  msSessions.delete(id); msCooldown.delete(id);
  if (settings.account && accId(settings.account) === id) settings.account = null;
  saveSettings();
  return true;
}
ipcMain.handle('auth:logout', () => {
  if (settings.account) removeAccount(accId(settings.account));
  else { settings.account = null; saveSettings(); }
  return true;
});
ipcMain.handle('accounts:list', () => {
  syncAccounts();
  return { active: settings.account ? accId(settings.account) : null, list: (settings.accounts || []).map(pubAcc) };
});
ipcMain.handle('accounts:switch', (_e, { id } = {}) => {
  const a = (settings.accounts || []).find((x) => accId(x) === id);
  if (!a) return { ok: false, error: 'Аккаунт не найден' };
  settings.account = { ...a };
  saveSettings();
  return { ok: true, account: { type: a.type || 'microsoft', name: a.name, uuid: a.uuid } };
});
ipcMain.handle('accounts:remove', (_e, { id } = {}) => {
  if (!removeAccount(id)) return { ok: false, error: 'Аккаунт не найден' };
  return { ok: true, active: settings.account ? accId(settings.account) : null, account: settings.account ? { type: settings.account.type || 'microsoft', name: settings.account.name, uuid: settings.account.uuid } : null };
});

// ───────────────────────── Авторизация Ely.by ─────────────────────────
// Ely.by — Yggdrasil-совместимый сервер. В игру он подключается через authlib-injector.
const ELY_AUTH = 'https://authserver.ely.by';
const ELY_ALI = 'https://authserver.ely.by/api/authlib-injector';
async function elyPost(route, body) {
  const r = await fetch(ELY_AUTH + route, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  const text = await r.text();
  let json = {};
  try { json = JSON.parse(text); } catch (e) { /* 204 без тела */ }
  return { ok: r.ok, status: r.status, json };
}
function elyError(j, status) {
  const m = String((j && j.errorMessage) || '');
  if (/two factor/i.test(m)) return 'Аккаунт защищён двухфакторной аутентификацией — введи код из приложения.';
  if (/invalid credentials|invalid nickname or password/i.test(m)) return 'Неверный логин или пароль.';
  if (/too many|temporar|blocked/i.test(m)) return 'Слишком много попыток входа. Подожди немного и повтори.';
  if (/not migrated|account.*(banned|suspend)/i.test(m)) return 'Аккаунт Ely.by заблокирован или не активирован: ' + m;
  return m || `Ely.by ответил ${status}`;
}
ipcMain.handle('auth:ely', async (_e, { username, password, totp }) => {
  try {
    username = String(username || '').trim();
    if (!username || !password) return { ok: false, error: 'Введи логин и пароль.' };
    const clientToken = (settings.account && settings.account.ely && settings.account.ely.clientToken) || require('crypto').randomUUID().replace(/-/g, '');
    const r = await elyPost('/auth/authenticate', { username, password: totp ? `${password}:${String(totp).trim()}` : password, clientToken, requestUser: true });
    if (!r.ok) {
      const msg = String(r.json.errorMessage || '');
      const needTotp = /two factor/i.test(msg);
      // с кодом сервер может ответить и «неверный пароль» — тогда причина может быть в коде
      const error = needTotp && totp ? 'Неверный код двухфакторной защиты.'
        : totp && /invalid credentials|invalid nickname or password/i.test(msg) ? 'Неверный пароль или код двухфакторной защиты.'
        : elyError(r.json, r.status);
      return { ok: false, needTotp: needTotp || !!totp, error };
    }
    const j = r.json;
    const prof = j.selectedProfile || (j.availableProfiles && j.availableProfiles[0]);
    if (!prof) return { ok: false, error: 'На аккаунте Ely.by нет игрового профиля.' };
    settings.account = { type: 'elyby', name: prof.name, uuid: prof.id, ely: { accessToken: j.accessToken, clientToken: j.clientToken || clientToken } };
    saveSettings();
    return { ok: true, account: { type: 'elyby', name: prof.name, uuid: prof.id } };
  } catch (e) {
    return { ok: false, error: /timeout|fetch failed/i.test(String(e.message || e)) ? 'Нет связи с Ely.by. Проверь интернет.' : String(e && e.message ? e.message : e) };
  }
});
// Токен для запуска игры: проверяем, при необходимости обновляем
async function getElyAuth() {
  const acc = settings.account, t = acc.ely;
  if (!t || !t.accessToken) throw new Error('Войди в аккаунт Ely.by заново.');
  let r = await elyPost('/auth/validate', { accessToken: t.accessToken });
  if (!r.ok) {
    r = await elyPost('/auth/refresh', { accessToken: t.accessToken, clientToken: t.clientToken, requestUser: true });
    if (!r.ok) throw new Error('Сессия Ely.by истекла — войди в аккаунт заново (кнопка справа вверху).');
    t.accessToken = r.json.accessToken;
    saveSettings();
  }
  return { access_token: t.accessToken, client_token: t.clientToken, uuid: acc.uuid, name: acc.name, user_properties: '{}', meta: { type: 'mojang' } };
}
// authlib-injector подменяет серверы авторизации игры на Ely.by
async function ensureAuthlib(tracker) {
  const dir = path.join(ROOT, 'authlib-injector');
  const file = path.join(dir, 'authlib-injector.jar');
  if (exists(file) && fs.statSync(file).size > 10000) return file;
  fs.mkdirSync(dir, { recursive: true });
  tracker.setStage('Скачиваю authlib-injector (для Ely.by)', { indeterminate: true });
  let url = null, sha256 = null;
  try {
    const j = await getJSON('https://authlib-injector.yushi.moe/artifact/latest.json');
    url = j.download_url; sha256 = j.checksums && j.checksums.sha256;
  } catch (e) { /* пойдём на запасной адрес */ }
  const urls = [url, 'https://github.com/yushijinhun/authlib-injector/releases/download/v1.2.5/authlib-injector-1.2.5.jar'].filter(Boolean);
  let last;
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (sha256 && u === url && require('crypto').createHash('sha256').update(buf).digest('hex') !== sha256) throw new Error('не совпала контрольная сумма');
      if (buf.length < 10000 || buf.readUInt32BE(0) !== 0x504b0304) throw new Error('скачан не jar-файл');
      fs.writeFileSync(file, buf);
      return file;
    } catch (e) { last = e; }
  }
  throw new Error('Не удалось скачать authlib-injector: ' + (last && last.message ? last.message : last));
}
// Скин с Ely.by (по профилю на сессионном сервере)
async function syncElySkin() {
  const acc = settings.account;
  const r = await fetch(`${ELY_AUTH}/session/profile/${acc.uuid}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
  lastSkinSync = Date.now();
  if (!r.ok) return { ok: true, imported: false };
  const prof = await r.json();
  const prop = (prof.properties || []).find((p) => p.name === 'textures');
  if (!prop) return { ok: true, imported: false };
  const tex = (JSON.parse(Buffer.from(prop.value, 'base64').toString('utf8')).textures) || {};
  if (!tex.SKIN || !tex.SKIN.url) return { ok: true, imported: false };
  const model = tex.SKIN.metadata && tex.SKIN.metadata.model === 'slim' ? 'slim' : 'classic';
  const pr = await fetch(tex.SKIN.url.replace(/^http:/, 'https:'), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
  if (!pr.ok) throw new Error('Не удалось скачать скин: ' + pr.status);
  const buf = Buffer.from(await pr.arrayBuffer());
  if (!isPng(buf)) throw new Error('Ely.by вернул не PNG');
  const hash = require('crypto').createHash('sha1').update(buf).digest('hex');
  const list = readSkins();
  let sk = list.find((x) => x.texture === hash);
  let imported = false;
  if (!sk) {
    const id = 'ely-' + hash.slice(0, 10);
    fs.writeFileSync(path.join(SKINS_DIR, id + '.png'), buf);
    sk = { id, name: `${acc.name} (Ely.by)`, model, file: id + '.png', texture: hash, source: 'elyby' };
    list.push(sk);
    imported = true;
  } else if (sk.source === 'elyby' && sk.model !== model) sk.model = model;
  writeSkins(list);
  settings.activeSkin = sk.id;
  saveSettings();
  return { ok: true, imported, activeSkin: sk.id };
}

// ───────────────────────── Лог игры и разбор вылетов ─────────────────────────
const gameLog = []; // последние строки вывода игры
function pushLog(raw) {
  for (const l of String(raw).split(/\r?\n/)) {
    if (!l.trim()) continue;
    gameLog.push(l);
    send('game:log', l);
  }
  if (gameLog.length > 5000) gameLog.splice(0, gameLog.length - 4000);
}
const CRASH_RULES = [
  { re: /java\.lang\.OutOfMemoryError|Could not reserve enough space|There is insufficient memory|GC overhead limit/i,
    text: 'Не хватает памяти. Увеличь выделенное ОЗУ в настройках игры (но оставь системе хотя бы 2 ГБ) или убери тяжёлые моды и шейдеры.' },
  { re: /UnsupportedClassVersionError|compiled by a more recent version of the Java Runtime|class file version \d+/i,
    text: 'Не та версия Java для этой версии игры или мода. Лаунчер подбирает Java сам: если Java указана вручную, верни автоматический выбор.' },
  { re: /Incompatible mod set|Mod resolution failed|Could not find required mod|Missing or unsupported mandatory dependencies|Unmet dependency|requires (?:any )?version/i,
    text: 'Моду не хватает зависимости или версия не подходит. Установи недостающие моды (часто это Fabric API, а на Quilt ещё Quilted Fabric API) либо обнови или удали проблемный мод.',
    detail: /requires|depends on|missing|unmet|mandatory|incompatible/i },
  { re: /DuplicateModsFoundException|Duplicate mods?\b/i, text: 'В папке модов лежат дубликаты одного и того же мода. Оставь только одну версию.', detail: /duplicate|mod id|files?:/i },
  { re: /Mixin apply failed|MixinApplyError|InvalidInjectionException|MixinTransformerError|Mixin transformation of|MixinInitialisationError/i,
    text: 'Мод конфликтует с другим модом или не подходит под эту версию игры или загрузчик (ошибка Mixin). Попробуй отключить последние установленные моды.',
    detail: /mixin config|mixin apply|failed|from mod|\[.*\.mixins?\.json/i },
  { re: /NoSuchMethodError|NoSuchFieldError|NoClassDefFoundError|ClassNotFoundException/i,
    text: 'Мод написан под другую версию игры или другой загрузчик (Fabric, Quilt, Forge, NeoForge) либо ему не хватает библиотеки.' },
  { re: /ZipException|zip file is empty|Invalid or corrupt jarfile|zip END header not found|Could not load mod .*\.jar/i,
    text: 'Повреждён файл мода или библиотеки. Удали последний установленный мод или скачай его заново.' },
  { re: /EXCEPTION_ACCESS_VIOLATION|A fatal error has been detected by the Java Runtime|SIGSEGV|nvoglv64|atio6axx|ig9icd64|igd10iumd/i,
    text: 'Сбой на уровне Java или видеодрайвера. Обнови драйвер видеокарты, отключи оверлеи (Discord, Steam, MSI Afterburner) и попробуй без шейдеров.' },
  { re: /GLFW error|Failed to create window|GLFW_VERSION_UNAVAILABLE|pixel format not accelerated|OpenGL.*(not supported|unavailable)/i,
    text: 'Видеокарта или драйвер не поддерживает нужный OpenGL. Обнови драйвер, а на ноутбуке выбери дискретную видеокарту в настройках лаунчера.' },
  { re: /Invalid session|Failed to verify username|Bad login|Not authenticated|multiplayer\.disconnect\.unverified_username/i,
    text: 'Проблема со входом в аккаунт. Выйди и войди заново (для Ely.by тоже).' },
];
function analyzeCrash(text) {
  const hints = [];
  for (const r of CRASH_RULES) {
    if (!r.re.test(text)) continue;
    const details = [];
    if (r.detail) for (const l of text.split(/\r?\n/)) if (r.detail.test(l) && details.length < 4) details.push(l.trim().slice(0, 220));
    hints.push({ text: r.text, details });
    if (hints.length >= 3) break;
  }
  const suspects = [];
  const m = text.match(/Suspected Mods?:\s*([^\n]*(?:\n[ \t]+[^\n]+){0,5})/i);
  if (m) for (const l of m[1].split(/\r?\n/)) { const t = l.trim(); if (t && !/^none$/i.test(t) && suspects.length < 5) suspects.push(t.slice(0, 160)); }
  const d = text.match(/^Description:\s*(.+)$/m);
  return { hints, suspects, description: d ? d[1].trim() : '' };
}
function findCrashFiles(dir, since) {
  const out = [];
  for (const [sub, re] of [['crash-reports', /^crash-.*\.txt$/i], ['', /^hs_err_pid\d+\.log$/i]]) {
    const d = path.join(dir, sub);
    if (!exists(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!re.test(f)) continue;
      const full = path.join(d, f);
      try { const st = fs.statSync(full); if (st.mtimeMs >= since - 3000) out.push({ full, name: f, mtime: st.mtimeMs }); } catch (e) { /* пропускаем */ }
    }
  }
  return out.sort((a, b) => b.mtime - a.mtime);
}
function handleCrash({ code, dir, since, label }) {
  try {
    const files = findCrashFiles(dir, since);
    let text = gameLog.slice(-600).join('\n');
    if (files[0]) { try { text = fs.readFileSync(files[0].full, 'utf8').slice(0, 300 * 1024) + '\n' + text; } catch (e) { /* читаем лог */ } }
    const a = analyzeCrash(text);
    send('game:crash', { code, label, ...a, report: files[0] ? { name: files[0].name, path: files[0].full } : null });
    if (win) { win.show(); win.focus(); }
  } catch (e) {
    console.warn('crash analysis', e.message);
    send('game:crash', { code, label, hints: [], suspects: [], description: '', report: null }); // окно с ошибкой покажем в любом случае
    if (win) { win.show(); win.focus(); }
  }
}
ipcMain.handle('game:getLog', () => gameLog.slice(-3000));
ipcMain.handle('file:reveal', (_e, p) => {
  const full = path.resolve(String(p || ''));
  if (!full.startsWith(path.resolve(ROOT) + path.sep)) return false;
  shell.showItemInFolder(full);
  return true;
});
ipcMain.handle('clipboard:write', (_e, text) => { require('electron').clipboard.writeText(String(text || '')); return true; });
ipcMain.handle('log:upload', async () => {
  try {
    if (!gameLog.length) return { ok: false, error: 'Лог пуст' };
    const content = gameLog.slice(-20000).join('\n');
    const r = await fetch('https://api.mclo.gs/1/log', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': UA }, body: 'content=' + encodeURIComponent(content), signal: AbortSignal.timeout(20000) });
    const j = await r.json();
    if (!j.success) throw new Error(j.error || 'сервис не принял лог');
    return { ok: true, url: j.url };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// ───────────────────────── Обновление самого лаунчера ─────────────────────────
// Обновления берутся только из GitHub Releases. Репозиторий задаётся в package.json (build.publish)
// командой: node scripts/set-repo.js владелец/репозиторий
// Репозиторий зашит в код: electron-builder не кладёт раздел build из package.json внутрь собранного приложения,
// поэтому в установленной версии прочитать его оттуда нельзя. Сменить репозиторий: node scripts/set-repo.js
const GH = { provider: 'github', owner: 'Deilgame', repo: 'Rubix-Launcher', releaseType: 'release' };
const NO_REPO = 'Репозиторий GitHub не указан: выполни node scripts/set-repo.js владелец/репозиторий';
let updater = null;
let updateInfo = { status: 'idle' };
let updChecking = false;      // идёт проверка: ошибки отдельных источников не показываем, пока не опробуем все
let updInstallTimer = null;
function setUpdate(patch) { updateInfo = { ...updateInfo, ...patch }; send('update:state', updateInfo); }
const errText = (e) => String(e && e.message ? e.message : e).split('\n')[0].slice(0, 200);

const verNum = (v) => String(v || '').replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
const verGt = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length, 3); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
// Ручная проверка по последнему релизу GitHub (работает и без установки, например при запуске через npm start)
async function manualUpdateCheck() {
  updChecking = true;
  setUpdate({ status: 'checking', error: null, manual: true });
  try {
    if (!GH) throw new Error(NO_REPO);
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch(`https://api.github.com/repos/${GH.owner}/${GH.repo}/releases/latest`, { signal: ctrl.signal, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'RUBIX-Launcher' } }).finally(() => clearTimeout(tm));
    if (r.status === 404) throw new Error('на GitHub пока нет опубликованных релизов');
    if (!r.ok) throw new Error('GitHub ответил ' + r.status);
    const tag = String((await r.json()).tag_name || '').replace(/^v/i, '');
    if (!tag) throw new Error('у релиза нет версии');
    setUpdate(verGt(tag, app.getVersion()) ? { status: 'available', version: tag, current: app.getVersion(), manual: true } : { status: 'latest', version: tag, manual: true });
  } catch (e) { setUpdate({ status: 'error', error: errText(e), manual: true }); }
  finally { updChecking = false; }
  return updateInfo;
}
async function runUpdateCheck() {
  if (updChecking) return updateInfo;
  if (!updater) return manualUpdateCheck();
  if (['downloading', 'ready', 'installing'].includes(updateInfo.status)) return updateInfo;
  if (!GH) { setUpdate({ status: 'error', error: NO_REPO }); return updateInfo; }
  updChecking = true;
  let lastErr = null;
  try { updater.setFeedURL(GH); await updater.checkForUpdates(); } catch (e) { lastErr = e; } finally { updChecking = false; }
  if (lastErr) setUpdate({ status: 'error', error: errText(lastErr) });
  return updateInfo;
}

// Установка: если игра запущена, ждём её закрытия, чтобы не убить её посреди сессии
function scheduleInstall() {
  if (updInstallTimer || !updater) return;
  const tick = () => {
    if (proc) { updInstallTimer = setTimeout(tick, 5000); return; }
    updInstallTimer = null;
    setUpdate({ status: 'installing' });
    setTimeout(() => {
      try { rpc.stop(); } catch {}
      updater.quitAndInstall(true, true); // тихая установка поверх и автозапуск новой версии
    }, 2500);
  };
  updInstallTimer = setTimeout(tick, 1500);
}

function initUpdater() {
  if (!app.isPackaged) { updateInfo = { status: 'dev' }; return; } // в режиме разработки обновлять нечего
  try { updater = require('electron-updater').autoUpdater; } catch (e) { updateInfo = { status: 'error', error: 'Не найден модуль обновлений (npm install)' }; return; }
  updater.autoDownload = false;          // сначала предлагаем обновиться плашкой, качаем после согласия
  updater.autoInstallOnAppQuit = true;   // если что-то пошло не так — поставится при закрытии лаунчера
  updater.allowPrerelease = false;
  updater.on('checking-for-update', () => setUpdate({ status: 'checking', error: null }));
  updater.on('update-available', (i) => {
    let notes = typeof i.releaseNotes === 'string' ? i.releaseNotes : Array.isArray(i.releaseNotes) ? i.releaseNotes.map((n) => n && n.note).filter(Boolean).join('\n') : '';
    notes = notes.replace(/<br\s*\/?>|<\/(p|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim().slice(0, 700);
    setUpdate({ status: 'available', version: i.version, current: app.getVersion(), notes, percent: 0, transferred: 0, total: 0, speed: 0 });
  });
  updater.on('update-not-available', () => setUpdate({ status: 'latest' }));
  updater.on('download-progress', (p) => setUpdate({ status: 'downloading', percent: Math.round(p.percent), transferred: p.transferred || 0, total: p.total || 0, speed: p.bytesPerSecond || 0 }));
  updater.on('update-downloaded', (i) => { setUpdate({ status: 'ready', version: (i && i.version) || updateInfo.version }); scheduleInstall(); });
  updater.on('error', (e) => { if (!updChecking) setUpdate({ status: 'error', error: errText(e) }); });
}
ipcMain.handle('update:state', () => updateInfo);
ipcMain.handle('update:check', () => runUpdateCheck());
ipcMain.handle('update:download', async () => { // оставлено для совместимости: обычно скачивание уже идёт само
  if (updater && updateInfo.status === 'available') {
    setUpdate({ status: 'downloading', percent: 0, transferred: 0, total: 0, speed: 0 });
    try { await updater.downloadUpdate(); } catch (e) { setUpdate({ status: 'error', error: errText(e) }); }
  }
  return updateInfo;
});
ipcMain.handle('update:install', () => {
  if (updater && updateInfo.status === 'ready') { if (updInstallTimer) clearTimeout(updInstallTimer); updInstallTimer = null; scheduleInstall(); }
});

// ───────────────────────── Автоматические JVM-аргументы ─────────────────────────
// Подбираются под версию игры, загрузчик и число модов, чтобы сборка стартовала без ручной настройки.
const mcMinor = (mc) => { const m = /^1\.(\d+)/.exec(String(mc || '')); return m ? +m[1] : 99; };
const argKey = (a) => { const m = /^(-XX:[+-]?[A-Za-z0-9_]+|-D[^=]+|-Xss|-Xms|-Xmx)/.exec(a); return m ? m[1].replace(/^-XX:[+-]/, '-XX:') : a; };
function autoJvmArgs({ mc, loader, mods = 0 }) {
  const minor = mcMinor(mc);
  const a = ['-Dfile.encoding=UTF-8', '-Djava.net.preferIPv4Stack=true', '-Dlog4j2.formatMsgNoLookups=true'];
  if (loader === 'forge' && minor <= 12) a.push('-Dfml.ignoreInvalidMinecraftCertificates=true', '-Dfml.ignorePatchDiscrepancies=true'); // старые Forge иначе ругаются на подпись
  if (mods >= 100) a.push('-XX:ReservedCodeCacheSize=512m'); // тяжёлые сборки упираются в кэш кода JIT
  return a;
}
function autoRamMb(mods) {
  const want = mods >= 250 ? 8192 : mods >= 150 ? 6144 : mods >= 60 ? 4096 : 3072;
  const cap = Math.floor((os.totalmem() / 1048576) * 0.7 / 512) * 512; // не больше 70% оперативной памяти
  return Math.max(2048, Math.min(want, cap));
}
const countMods = (dir) => { try { return fs.readdirSync(path.join(dir, 'mods')).filter((f) => /\.jar$/i.test(f)).length; } catch (e) { return 0; } };
// MCLC не передаёт jvm-аргументы из профиля Forge/NeoForge (-p, --add-modules, --add-opens, -DlibraryDirectory...),
// без них Forge 1.17+ падает с «module java.base does not "opens java.lang.invoke"». Берём их из json профиля сами.
function profileJvmArgs(id) {
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(ROOT, 'versions', id, `${id}.json`), 'utf8')); } catch { return []; }
  const list = (j.arguments && j.arguments.jvm) || [];
  const osName = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux';
  const vars = { library_directory: path.join(ROOT, 'libraries').replace(/\\/g, '/'), classpath_separator: process.platform === 'win32' ? ';' : ':', version_name: id };
  const allowed = (rules) => {
    if (!rules) return true;
    let ok = false;
    for (const r of rules) {
      const hit = !r.features && (!r.os || !r.os.name || r.os.name === osName);
      if (hit) ok = r.action === 'allow';
    }
    return ok;
  };
  const flat = [];
  for (const a of list) {
    if (typeof a === 'string') flat.push(a);
    else if (a && allowed(a.rules)) flat.push(...[].concat(a.value));
  }
  const out = [];
  for (let i = 0; i < flat.length; i++) {
    const a = flat[i];
    if (a === '-cp' || a === '-classpath') { i++; continue; } // classpath собирает MCLC
    const s = a.replace(/\$\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    if (s.includes('${') || /^-Djava\.library\.path|^-Dminecraft\.launcher/.test(s)) continue;
    out.push(s);
  }
  return out;
}
const mergeJvm = (auto, rest) => { const have = new Set(rest.map(argKey)); return [...auto.filter((x) => !have.has(argKey(x))), ...rest]; };

// ───────────────────────── Запуск игры ─────────────────────────
let proc = null;
const AIKAR_LITE = [
  '-XX:+UseG1GC', '-XX:+ParallelRefProcEnabled', '-XX:MaxGCPauseMillis=200', '-XX:+UnlockExperimentalVMOptions',
  '-XX:+DisableExplicitGC', '-XX:G1NewSizePercent=30', '-XX:G1MaxNewSizePercent=40', '-XX:G1HeapRegionSize=8M',
  '-XX:G1ReservePercent=20', '-XX:G1HeapWastePercent=5', '-XX:G1MixedGCCountTarget=4',
  '-XX:InitiatingHeapOccupancyPercent=15', '-XX:G1MixedGCLiveThresholdPercent=90', '-XX:G1RSetUpdatingPauseTimePercent=5',
  '-XX:SurvivorRatio=32', '-XX:+PerfDisableSharedMem', '-XX:MaxTenuringThreshold=1',
];
const splitArgs = (str) => (String(str || '').match(/"[^"]*"|\S+/g) || []).map((a) => a.replace(/^"|"$/g, ''));

ipcMain.handle('game:play', async (_e, sel) => {
  if (proc) return { ok: false, error: 'Игра уже запущена' };
  const tracker = net.createTracker((p) => send('game:progress', p));
  try {
    const r = resolveSelection(sel);
    if (!r.mc) throw new Error('Не выбрана версия');
    if (!loaders.LOADERS.includes(r.loader)) throw new Error(`Загрузчик ${r.loader} пока не поддерживается`);
    { // нужно ли что-то скачивать: если да — проверяем место заранее
      let need = 0;
      if (!exists(path.join(ROOT, 'versions', r.mc, `${r.mc}.jar`))) need += 1.3 * GB; // игра, библиотеки, ресурсы, Java
      if (r.loader !== 'vanilla' && !scanInstalled().some((v) => v.kind === r.loader && v.mc === r.mc)) need += 0.5 * GB;
      needSpace(need);
    }

    rpc.set(baseActivity({ details: 'Готовится к запуску', state: rpcLabel(r) }));
    tracker.setStage('Вход в аккаунт', { indeterminate: true });
    const auth = isEly() ? await getElyAuth() : isOffline() ? getOfflineAuth() : await getMc();
    let elyAgent = null;
    if (isEly()) elyAgent = `-javaagent:${await ensureAuthlib(tracker)}=${ELY_ALI}`;

    tracker.setStage('Получаю данные о версии', { indeterminate: true });
    const { entry, json: vjson } = await getVersionJson(r.mc);

    await net.ctl.gate();
    const javaPath = await ensureJava(vjson, tracker);
    await net.ctl.gate();
    await net.prefetchVersion(vjson, ROOT, tracker);
    await net.ctl.gate();

    const version = { number: r.mc, type: entry.type };
    if (r.loader === 'fabric' || r.loader === 'quilt') {
      const title = LOADER_TITLE[r.loader];
      tracker.setStage(`Подготавливаю ${title}`, { indeterminate: true });
      const f = await (r.loader === 'quilt' ? loaders.ensureQuilt : loaders.ensureFabric)(ROOT, r.mc, r.loaderVersion);
      tracker.setStage(`Скачиваю библиотеки ${title}`);
      await net.runJobs(net.collectLibraryJobs(f.profile, ROOT), tracker);
      version.custom = f.id;
    } else if (r.loader === 'forge' || r.loader === 'neoforge') {
      const f = await loaders.ensureForgeLike({ root: ROOT, mc: r.mc, loader: r.loader, wanted: r.loaderVersion, javaExe: javaExeFor(javaPath), tracker });
      version.custom = f.id;
    } else if (r.loader === 'optifine') {
      const f = await optifine.ensureCore({ root: ROOT, mc: r.mc, vjson, javaExe: javaExeFor(javaPath), tracker, wanted: r.loaderVersion });
      version.custom = f.id;
    }

    // Переключение видеокарты (Windows: «Настройка графики для приложений»)
    await gpu.setGpuPreference(gpu.javaPair(javaPath), settings.gpu);

    await net.ctl.gate();
    tracker.setStage('Проверяю файлы игры', { indeterminate: true, control: false });
    // Аргументы JVM под сборку: по данным из instance.json, а для старых установок считаем на лету
    let autoArgs = [], ramMb = settings.ram;
    if (settings.autoJvm !== false) {
      const mods = countMods(r.dir);
      autoArgs = r.jvmArgs || autoJvmArgs({ mc: r.mc, loader: r.loader, mods });
      if (r.inst) ramMb = Math.min(Math.max(settings.ram, r.ram || autoRamMb(mods)), Math.floor((os.totalmem() / 1048576) * 0.75));
    }
    const launcher = new Client();
    const opts = {
      authorization: auth,
      root: ROOT,
      javaPath,
      version,
      memory: { max: `${ramMb}M`, min: `${Math.min(ramMb, 2048)}M` },
      customArgs: mergeJvm(autoArgs, [...(elyAgent ? [elyAgent] : []), ...(settings.optimizedGC ? AIKAR_LITE : []), ...splitArgs(settings.jvmArgs)]),
      overrides: { gameDirectory: r.dir },
    };
    if (version.custom) { // аргументы модульной загрузки из профиля Forge/NeoForge
      const pa = profileJvmArgs(version.custom);
      if (pa.length && !opts.customArgs.includes('--add-modules')) opts.customArgs = [...pa, ...opts.customArgs];
    }
    prepareGameDir(r.dir);
    gameLog.length = 0;
    if (r.inst) {
      tracker.setStage('Проверяю моды сборки', { indeterminate: true });
      try { await verifyPackFiles(r.dir, tracker); } catch (e) { if (e.cancelled) throw e; pushLog('[RUBIX] Не удалось проверить моды сборки: ' + e.message); }
    }
    const launchedAt = Date.now();
    let playStart = 0;
    const skey = statKey(sel);

    launcher.on('progress', (e) => {
      if (e.total) { tracker.filesTotal = e.total; tracker.filesDone = e.task; tracker.indeterminate = false; tracker.flush(); }
    });
    launcher.on('download', (name) => tracker.setFile(String(name)));
    launcher.on('package-extract', () => { tracker.setStage('Распаковываю нативные библиотеки', { indeterminate: true }); });
    launcher.on('data', (line) => pushLog(line));
    launcher.on('debug', (line) => pushLog(line));
    launcher.on('close', (code) => {
      const stopped = stopRequested; stopRequested = false;
      proc = null;
      rpcIdle();
      if (playStart) { const st = loadStats(); const o = st[skey] || {}; st[skey] = { last: playStart, ms: (o.ms || 0) + (Date.now() - playStart) }; saveStats(st); playStart = 0; }
      send('game:state', { running: false, code, stopped });
      if (code !== 0 && !stopped) handleCrash({ code, dir: r.dir, since: launchedAt, label: rpcLabel(r) });
      if (win && settings.minimizeOnLaunch) {
        win.show();
        win.restore();
      }
    });

    proc = await launcher.launch(opts);
    if (!proc) throw new Error('Не удалось запустить игру. Подробности в логе.');
    rpc.set(baseActivity({ details: `Играет в ${rpcPlay(r)}`, timestamps: { start: Date.now() } }));
    playStart = Date.now();
    send('game:state', { running: true });
    if (settings.minimizeOnLaunch) setTimeout(() => win && win.minimize(), 1500);
    return { ok: true };
  } catch (e) {
    proc = null;
    rpcIdle();
    if (e.cancelled || net.ctl.cancelled) return { ok: false, cancelled: true, error: 'Загрузка отменена' };
    return failOf(e);
  }
});
let stopRequested = false;
ipcMain.handle('game:stop', () => {
  if (proc) { stopRequested = true; proc.kill(); }
  return true;
});

// ───────────────────────── Скины ─────────────────────────
function readSkins() {
  try {
    return JSON.parse(fs.readFileSync(SKINS_INDEX, 'utf8'));
  } catch {
    return [];
  }
}
const writeSkins = (l) => fs.writeFileSync(SKINS_INDEX, JSON.stringify(l, null, 2));

ipcMain.handle('skins:list', () =>
  readSkins().map((s) => ({
    ...s,
    dataUrl: 'data:image/png;base64,' + fs.readFileSync(path.join(SKINS_DIR, s.file)).toString('base64'),
  }))
);
ipcMain.handle('skins:add', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Выбери скин', filters: [{ name: 'PNG', extensions: ['png'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
  const buf = fs.readFileSync(r.filePaths[0]);
  if (buf.readUInt32BE(0) !== 0x89504e47) return { ok: false, error: 'Это не PNG' };
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== 64 || (h !== 64 && h !== 32)) return { ok: false, error: `Скин должен быть 64×64 или 64×32, а у файла ${w}×${h}` };
  const id = Date.now().toString(36);
  fs.writeFileSync(path.join(SKINS_DIR, id + '.png'), buf);
  const list = readSkins();
  list.push({ id, name: path.basename(r.filePaths[0], '.png'), model: 'classic', file: id + '.png' });
  writeSkins(list);
  return { ok: true, id };
});
ipcMain.handle('skins:update', (_e, { id, name, model }) => {
  const list = readSkins();
  const s = list.find((x) => x.id === id);
  if (s) {
    if (name) s.name = name;
    if (model) s.model = model;
    writeSkins(list);
  }
  return true;
});
ipcMain.handle('skins:delete', (_e, id) => {
  const list = readSkins();
  const s = list.find((x) => x.id === id);
  if (s) {
    try {
      fs.unlinkSync(path.join(SKINS_DIR, s.file));
    } catch {}
    writeSkins(list.filter((x) => x.id !== id));
    if (settings.activeSkin === id) {
      settings.activeSkin = null;
      saveSettings();
    }
  }
  return true;
});
const MCS = 'https://api.minecraftservices.com/minecraft';
const texId = (url) => String(url || '').split('/').pop();
const isPng = (b) => b.length > 24 && b.readUInt32BE(0) === 0x89504e47;

ipcMain.handle('skins:apply', async (_e, id) => {
  if (isOffline()) return { ok: false, error: 'Офлайн-аккаунт не привязан к серверам скинов, поэтому в игре будет стандартный скин. Войди через Microsoft или Ely.by, чтобы сменить его.' };
  if (isEly()) return { ok: false, error: 'Для аккаунта Ely.by скин меняется на сайте ely.by (Профиль → Скин). В лаунчере он подтянется сам.' };
  try {
    const auth = await getMc();
    const headers = { Authorization: `Bearer ${auth.access_token}`, 'User-Agent': UA };
    if (!id) {
      const r = await fetch(`${MCS}/profile/skins/active`, { method: 'DELETE', headers });
      if (!r.ok) throw new Error('Mojang ответил ' + r.status);
    } else {
      const list = readSkins();
      const s = list.find((x) => x.id === id);
      if (!s) throw new Error('Скин не найден');
      const form = new FormData();
      form.append('variant', s.model === 'slim' ? 'slim' : 'classic');
      form.append('file', new Blob([fs.readFileSync(path.join(SKINS_DIR, s.file))], { type: 'image/png' }), 'skin.png');
      const r = await fetch(`${MCS}/profile/skins`, { method: 'POST', headers, body: form });
      if (!r.ok) throw new Error('Mojang ответил ' + r.status + ' ' + (await r.text()).slice(0, 120));
      // Mojang возвращает профиль — запоминаем id текстуры, чтобы синхронизация не создавала дубль
      try {
        const prof = await r.json();
        const act = (prof.skins || []).find((x) => x.state === 'ACTIVE');
        if (act) { s.texture = texId(act.url); writeSkins(list); }
      } catch {}
    }
    settings.activeSkin = id || null;
    saveSettings();
    lastSkinSync = Date.now(); // профиль Mojang обновляется с задержкой — не перезаписываем выбор
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

// ───────────────────────── Плащи аккаунта ─────────────────────────
const capeTex = new Map(); // url → data:image/png
async function capeDataUrl(url) {
  if (capeTex.has(url)) return capeTex.get(url);
  const r = await fetch(String(url).replace(/^http:/, 'https:'), { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('Не удалось скачать плащ: ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (!isPng(buf)) throw new Error('Mojang вернул не PNG');
  const d = 'data:image/png;base64,' + buf.toString('base64');
  capeTex.set(url, d);
  return d;
}
ipcMain.handle('capes:list', async () => {
  if (isOffline()) return { ok: false, offline: true, error: 'Плащи доступны только с лицензионным аккаунтом Microsoft.' };
  if (isEly()) return { ok: false, ely: true, error: 'Плащи Ely.by выбираются на сайте ely.by.' };
  try {
    const auth = await getMcSilent();
    if (!auth) return { ok: false, noAuth: true, error: 'Нет входа в аккаунт' };
    const r = await fetch(`${MCS}/profile`, { headers: { Authorization: `Bearer ${auth.access_token}`, 'User-Agent': UA } });
    if (!r.ok) throw new Error('Mojang ответил ' + r.status);
    const prof = await r.json();
    const capes = await Promise.all((prof.capes || []).map(async (c) => {
      let dataUrl = null;
      try { dataUrl = await capeDataUrl(c.url); } catch (e) { console.warn('cape', e.message); }
      return { id: c.id, alias: c.alias || 'Плащ', active: c.state === 'ACTIVE', dataUrl };
    }));
    return { ok: true, capes: capes.filter((c) => c.dataUrl) };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
ipcMain.handle('capes:set', async (_e, id) => {
  try {
    const auth = await getMc();
    const headers = { Authorization: `Bearer ${auth.access_token}`, 'User-Agent': UA };
    const r = id
      ? await fetch(`${MCS}/profile/capes/active`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ capeId: id }) })
      : await fetch(`${MCS}/profile/capes/active`, { method: 'DELETE', headers });
    if (!r.ok) throw new Error('Mojang ответил ' + r.status + ' ' + (await r.text()).slice(0, 120));
    return { ok: true };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});

// Подтягивает текущий скин с аккаунта Microsoft и делает его выбранным.
let lastSkinSync = 0;
async function syncMicrosoftSkin() {
  const auth = await getMcSilent();
  if (!auth) return { ok: false, error: 'Нет входа в аккаунт' };
  const r = await fetch(`${MCS}/profile`, { headers: { Authorization: `Bearer ${auth.access_token}`, 'User-Agent': UA } });
  if (!r.ok) throw new Error('Mojang ответил ' + r.status);
  const prof = await r.json();
  lastSkinSync = Date.now();
  const act = (prof.skins || []).find((x) => x.state === 'ACTIVE');
  if (!act || !act.url) return { ok: true, imported: false };
  const tex = texId(act.url);
  const model = String(act.variant).toUpperCase() === 'SLIM' ? 'slim' : 'classic';
  const list = readSkins();
  let s = list.find((x) => x.texture === tex);
  let imported = false;
  if (!s) {
    const pr = await fetch(act.url.replace(/^http:/, 'https:'), { headers: { 'User-Agent': UA } });
    if (!pr.ok) throw new Error('Не удалось скачать скин: ' + pr.status);
    const buf = Buffer.from(await pr.arrayBuffer());
    if (!isPng(buf)) throw new Error('Mojang вернул не PNG');
    const id = 'ms-' + tex.slice(0, 10);
    fs.writeFileSync(path.join(SKINS_DIR, id + '.png'), buf);
    s = { id, name: `${prof.name} (Microsoft)`, model, file: id + '.png', texture: tex, source: 'microsoft' };
    list.push(s);
    imported = true;
  } else if (s.model !== model && s.source === 'microsoft') s.model = model;
  writeSkins(list);
  settings.activeSkin = s.id;
  saveSettings();
  return { ok: true, imported, activeSkin: s.id };
}
ipcMain.handle('skins:sync', async (_e, { force } = {}) => {
  if (!force && Date.now() - lastSkinSync < 60 * 1000) return { ok: true, skipped: true, activeSkin: settings.activeSkin };
  if (isOffline()) return { ok: true, skipped: true, activeSkin: settings.activeSkin };
  try {
    return isEly() ? await syncElySkin() : await syncMicrosoftSkin();
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

// ───────────────────────── Каталог проектов ─────────────────────────
const MR = 'https://api.modrinth.com/v2';
const CF = 'https://api.curseforge.com/v1';
const CF_CLASS = { mod: 6, modpack: 4471, resourcepack: 12, shader: 6552, map: 17, datapack: 6945 };
const CF_LOADER = { forge: 1, fabric: 4, quilt: 5, neoforge: 6 };
// Для Quilt в поиске показываем моды Fabric: Quilt их запускает, а с пометкой Quilt в CurseForge почти ничего нет
const cfSearchLoader = (l) => CF_LOADER[l === 'quilt' ? 'fabric' : l];
const MR_TYPE = { mod: 'mod', modpack: 'modpack', resourcepack: 'resourcepack', shader: 'shader', datapack: 'datapack' };
const TARGET_DIR = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks', optifine: 'mods' };

const cfHeaders = () => {
  if (!settings.curseforgeKey) throw new Error('Для CurseForge нужен API-ключ: Настройки → Каталог');
  return { 'x-api-key': settings.curseforgeKey, Accept: 'application/json' };
};

ipcMain.handle('cf:check', async () => {
  const key = settings.curseforgeKey || '';
  if (!key) return { ok: false, text: 'Ключ не задан' };
  try {
    const r = await fetch(`${CF}/games/432`, { headers: { 'User-Agent': UA, 'x-api-key': key, Accept: 'application/json' } });
    const body = (await r.text()).replace(/\s+/g, ' ').slice(0, 140);
    return { ok: r.ok, text: `Длина ключа: ${key.length} (обычно 60). Ответ CurseForge: ${r.status}${r.ok ? ' — ключ рабочий' : ' ' + body}` };
  } catch (e) { return { ok: false, text: `Длина ключа: ${key.length}. Нет связи с CurseForge: ${e.message}` }; }
});
// ───────────────────────── Тематики проектов (категории каталога) ─────────────────────────
const CAT_RU = {
  // моды и датапаки
  adventure: 'Приключения', cursed: 'Проклятые', decoration: 'Декор', economy: 'Экономика', equipment: 'Снаряжение', food: 'Еда',
  'game-mechanics': 'Механики', library: 'Библиотеки', magic: 'Магия', management: 'Управление', minigame: 'Мини-игры', mobs: 'Мобы',
  optimization: 'Оптимизация', social: 'Социальные', storage: 'Хранение', technology: 'Технологии', transportation: 'Транспорт',
  utility: 'Утилиты', worldgen: 'Генерация мира',
  // сборки
  challenging: 'Сложные', combat: 'Бои', 'kitchen-sink': 'Всё и сразу', lightweight: 'Лёгкие', multiplayer: 'Мультиплеер', quests: 'Квесты',
  // шейдеры и ресурс-паки
  cartoon: 'Мультяшные', fantasy: 'Фэнтези', realistic: 'Реалистичные', 'semi-realistic': 'Полуреалистичные', 'vanilla-like': 'Как ванилла',
  modded: 'Для модов', simplistic: 'Минимализм', themed: 'Тематические', tweaks: 'Твики',
  // CurseForge
  'adventure-rpg': 'Приключения и RPG', 'armor-weapons-tools': 'Броня и инструменты', cosmetic: 'Косметика', 'mc-miscellaneous': 'Разное',
  miscellaneous: 'Разное', 'world-gen': 'Генерация мира', redstone: 'Редстоун', 'server-utility': 'Серверные', 'utility-qol': 'Утилиты и QoL',
  'library-api': 'Библиотеки', 'map-information': 'Карты и информация', education: 'Обучение', performance: 'Оптимизация', tech: 'Технологии',
  'adventure-and-rpg': 'Приключения и RPG', 'combat-pvp': 'Бои и PvP', 'extra-large': 'Огромные', hardcore: 'Хардкорные', 'map-based': 'На картах',
  'mini-game': 'Мини-игры', 'sci-fi': 'Научная фантастика', skyblock: 'Скайблок', 'small-light': 'Лёгкие', 'vanilla-plus': 'Ваниль+', exploration: 'Исследование',
  horror: 'Хоррор', animated: 'Анимированные', traditional: 'Традиционные', steampunk: 'Стимпанк', medieval: 'Средневековье', 'photo-realistic': 'Фотореализм',
};
const NOT_CATEGORY = new Set(['fabric', 'forge', 'neoforge', 'quilt', 'liteloader', 'modloader', 'rift', 'bukkit', 'spigot', 'paper', 'purpur', 'sponge', 'bungeecord', 'waterfall', 'velocity', 'folia', 'datapack', 'iris', 'optifine', 'minecraft', 'canvas', 'vanilla']);
const catCache = new Map();
ipcMain.handle('projects:categories', async (_e, { source, type }) => {
  if (source === 'optifine' || type === 'optifine') return { ok: true, cats: [] };
  if (source === 'inside') {
    try {
      const cats = await inside.categories(type);
      return cats.length ? { ok: true, cats } : { ok: false, cats: [] }; // пусто — не запоминаем, попробуем снова в следующий раз
    } catch (e) { return { ok: false, cats: [], error: String(e.message || e) }; }
  }
  const key = `${source}:${type}`;
  if (catCache.has(key)) return { ok: true, cats: catCache.get(key) };
  try {
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    let cats;
    if (source === 'curseforge') {
      const cls = CF_CLASS[type];
      const r = await getJSON(`${CF}/categories?gameId=432&classId=${cls}`, cfHeaders());
      cats = r.data.filter((c) => !c.isClass && c.parentCategoryId === cls).map((c) => ({ id: String(c.id), label: CAT_RU[c.slug] || c.name }));
    } else {
      const all = await getJSON(`${MR}/tag/category`);
      const want = type === 'datapack' ? 'mod' : MR_TYPE[type]; // у датапаков те же тематики, что у модов
      cats = all.filter((c) => c.project_type === want && (!c.header || c.header === 'categories') && !NOT_CATEGORY.has(c.name))
        .map((c) => ({ id: c.name, label: CAT_RU[c.name] || cap(c.name.replace(/-/g, ' ')) }));
    }
    cats.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
    catCache.set(key, cats);
    return { ok: true, cats };
  } catch (e) { return { ok: false, cats: [], error: String(e.message || e) }; }
});

ipcMain.handle('projects:search', async (_e, q) => {
  try {
    if (q.type === 'optifine') return await optifine.search(q);
    if (q.source === 'inside') return await inside.search(q);
    const limit = 20;
    const offset = (q.page || 0) * limit;
    if (q.source === 'curseforge') {
      const p = new URLSearchParams({ gameId: '432', classId: String(CF_CLASS[q.type]), pageSize: String(limit), index: String(offset), sortOrder: 'desc' });
      p.set('sortField', { relevance: '1', downloads: '6', updated: '3', newest: '11' }[q.sort] || '2');
      if (q.query) p.set('searchFilter', q.query);
      if (q.mc) p.set('gameVersion', q.mc);
      if (q.category) p.set('categoryId', String(q.category));
      if (q.type === 'mod' && q.loader && cfSearchLoader(q.loader)) p.set('modLoaderType', String(cfSearchLoader(q.loader)));
      const r = await getJSON(`${CF}/mods/search?${p}`, cfHeaders());
      return {
        ok: true,
        total: r.pagination.totalCount,
        hits: r.data.map((m) => ({
          source: 'curseforge',
          id: String(m.id),
          title: m.name,
          description: m.summary,
          icon: m.logo && m.logo.thumbnailUrl,
          downloads: m.downloadCount,
          author: (m.authors && m.authors[0] && m.authors[0].name) || '',
          url: m.links && m.links.websiteUrl,
        })),
      };
    }
    if (q.type === 'map') return { ok: false, error: 'Карты есть только в CurseForge — укажи API-ключ в Настройки → Каталог.' };
    const facets = [[`project_type:${MR_TYPE[q.type]}`]];
    if (q.mc) facets.push([`versions:${q.mc}`]);
    if (q.type === 'mod' && q.loader) facets.push(loaderFallbacks(q.loader).map((l) => `categories:${l}`)); // для Quilt: Quilt или Fabric
    if (q.category) facets.push([`categories:${q.category}`]);
    const p = new URLSearchParams({ query: q.query || '', facets: JSON.stringify(facets), index: q.sort || 'relevance', limit: String(limit), offset: String(offset) });
    const r = await getJSON(`${MR}/search?${p}`);
    return {
      ok: true,
      total: r.total_hits,
      hits: r.hits.map((h) => ({
        source: 'modrinth',
        id: h.project_id,
        title: h.title,
        description: h.description,
        icon: h.icon_url,
        downloads: h.downloads,
        author: h.author,
        url: `https://modrinth.com/${h.project_type}/${h.slug}`,
      })),
    };
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    if (q.source === 'curseforge' && /HTTP (401|403)/.test(msg)) {
      const detail = (msg.split(' — ')[1] || '').trim();
      return { ok: false, keyError: true, error: `CurseForge отклонил запрос (${/HTTP (\d+)/.exec(msg)[1]}${detail ? ': ' + detail : ''}). Нажми «Проверить» рядом с ключом в Настройки → Каталог. Пока можно пользоваться Modrinth.` };
    }
    return { ok: false, error: msg };
  }
});

// Подробности проекта для окна «Инфо» в поиске (Modrinth и CurseForge)
const relVersions = (list) => {
  const rel = (list || []).filter((v) => /^\d+\.\d+(\.\d+)?$/.test(v));
  const vs = rel.length ? rel : list || [];
  if (!vs.length) return '';
  const cmp = (a, b) => a.split('.').map(Number).reduce((r, n, i) => r || n - (Number(b.split('.')[i]) || 0), 0);
  const sorted = [...vs].sort(cmp);
  return sorted.length === 1 ? sorted[0] : `${sorted[0]} – ${sorted[sorted.length - 1]}`;
};
ipcMain.handle('projects:info', async (_e, { source, id }) => {
  try {
    if (source === 'curseforge') {
      const r = await getJSON(`${CF}/mods/${encodeURIComponent(id)}`, cfHeaders());
      const m = r.data || {};
      const gv = new Set();
      (m.latestFilesIndexes || []).forEach((f) => f.gameVersion && gv.add(f.gameVersion));
      return { ok: true, info: {
        updated: m.dateModified || null, published: m.dateCreated || null,
        downloads: m.downloadCount, categories: (m.categories || []).map((c) => c.name),
        authors: (m.authors || []).map((a) => a.name),
        versions: relVersions([...gv]), loaders: [], followers: m.thumbsUpCount || null,
      } };
    }
    if (source === 'modrinth') {
      const m = await getJSON(`${MR}/project/${encodeURIComponent(id)}`);
      const side = (a, b) => (a === 'unsupported' && b !== 'unsupported' ? 'Только сервер' : b === 'unsupported' && a !== 'unsupported' ? 'Только клиент' : a === 'required' || b === 'required' ? 'Клиент и сервер' : '');
      return { ok: true, info: {
        updated: m.updated || null, published: m.published || null,
        downloads: m.downloads, followers: m.followers,
        categories: (m.categories || []).filter((c) => !NOT_CATEGORY.has(c)).map((c) => CAT_RU[c] || c),
        loaders: (m.loaders || []).filter((l) => ['fabric', 'forge', 'neoforge', 'quilt'].includes(l)).map((l) => ({ fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt' }[l])),
        versions: relVersions(m.game_versions), license: (m.license && (m.license.name || m.license.id)) || '',
        side: side(m.client_side, m.server_side),
      } };
    }
    return { ok: false, error: 'Для этого каталога подробностей нет' };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

ipcMain.handle('saves:list', (_e, sel) => {
  const dir = path.join(useGameDir(sel), 'saves');
  if (!exists(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
});

// ───────────────────────── Контент выбранной версии ─────────────────────────
// У каждой версии/загрузчика/сборки своя папка игры, поэтому и список проектов свой.
const CONTENT_SUB = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks' };
const contentMeta = new Map(); // path|mtime|size → метаданные, чтобы не открывать jar повторно
function zipIcon(zip, name) {
  const e = name && zip.getEntry(String(name).replace(/^\/+/, ''));
  if (!e || e.header.size > 300 * 1024) return null;
  return 'data:image/png;base64,' + e.getData().toString('base64');
}
function readModMeta(file) {
  const m = {};
  try {
    const zip = new AdmZip(file);
    const fab = zip.getEntry('fabric.mod.json') || zip.getEntry('quilt.mod.json');
    if (fab) {
      const j = JSON.parse(fab.getData().toString('utf8').replace(/^\uFEFF/, ''));
      const q = j.quilt_loader && j.quilt_loader.metadata;
      const meta = q || j;
      m.title = meta.name || j.id;
      m.version = (q ? j.quilt_loader.version : j.version) || '';
      const au = (meta.authors || meta.contributors || []);
      m.author = (Array.isArray(au) ? au : Object.keys(au)).map((a) => (typeof a === 'string' ? a : a.name)).filter(Boolean)[0] || '';
      let ic = meta.icon;
      if (ic && typeof ic === 'object') ic = ic[Object.keys(ic).map(Number).sort((a, b) => b - a)[0]];
      m.icon = zipIcon(zip, ic);
    } else {
      const toml = zip.getEntry('META-INF/neoforge.mods.toml') || zip.getEntry('META-INF/mods.toml');
      if (toml) {
        const t = toml.getData().toString('utf8');
        const g = (k) => { const r = t.match(new RegExp('^\\s*' + k + '\\s*=\\s*["\']([^"\']*)["\']', 'm')); return r ? r[1] : ''; };
        m.title = g('displayName');
        m.version = g('version');
        if (/\$\{/.test(m.version)) {
          const mf = zip.getEntry('META-INF/MANIFEST.MF');
          const r = mf && mf.getData().toString('utf8').match(/Implementation-Version:\s*(\S+)/);
          m.version = r ? r[1] : '';
        }
        m.author = g('authors');
        m.icon = zipIcon(zip, g('logoFile'));
      }
    }
  } catch (e) { /* битый или нестандартный jar — покажем по имени файла */ }
  return m;
}
function readPackMeta(full, isDir) {
  try {
    if (isDir) {
      const ic = path.join(full, 'pack.png');
      return exists(ic) && fs.statSync(ic).size < 300 * 1024 ? { icon: 'data:image/png;base64,' + fs.readFileSync(ic).toString('base64') } : {};
    }
    return { icon: zipIcon(new AdmZip(full), 'pack.png') };
  } catch (e) { return {}; }
}
function safeContentFile(sel, type, file) {
  const sub = CONTENT_SUB[type];
  if (!sub) throw new Error('Неизвестный тип');
  if (!file || file !== path.basename(file) || file.includes('..')) throw new Error('Некорректное имя файла');
  return path.join(useGameDir(sel), sub, file);
}
ipcMain.handle('content:list', (_e, sel) => {
  try {
    const base = useGameDir(sel);
    const items = [];
    for (const [type, sub] of Object.entries(CONTENT_SUB)) {
      const dir = path.join(base, sub);
      if (!exists(dir)) continue;
      for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
        if (d.name.startsWith('.')) continue;
        const isDir = d.isDirectory();
        const enabled = !/\.disabled$/i.test(d.name);
        const clean = d.name.replace(/\.disabled$/i, '');
        if (type === 'mod' && (isDir || !/\.jar$/i.test(clean))) continue;
        const full = path.join(dir, d.name);
        let st; try { st = fs.statSync(full); } catch (e) { continue; }
        const key = `${full}|${st.mtimeMs}|${st.size}`;
        let meta = contentMeta.get(key);
        if (!meta) {
          meta = type === 'mod' ? (st.size < 120 * 1024 * 1024 ? readModMeta(full) : {}) : readPackMeta(full, isDir);
          contentMeta.set(key, meta);
        }
        items.push({ type, file: d.name, title: meta.title || clean.replace(/\.(jar|zip)$/i, ''), version: meta.version || '', author: meta.author || '', icon: meta.icon || null, size: isDir ? 0 : st.size, enabled, added: st.mtimeMs });
      }
    }
    return { ok: true, items };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
// ── Подробности об установленном файле (кнопка «Инфо» в «Контенте») ──
const PACK_FORMATS = { 1: '1.6–1.8.9', 2: '1.9–1.10.2', 3: '1.11–1.12.2', 4: '1.13–1.14.4', 5: '1.15–1.16.1', 6: '1.16.2–1.16.5', 7: '1.17–1.17.1', 8: '1.18–1.18.2', 9: '1.19–1.19.2', 12: '1.19.3', 13: '1.19.4', 15: '1.20–1.20.1', 18: '1.20.2', 22: '1.20.3–1.20.4', 32: '1.20.5–1.20.6', 34: '1.21–1.21.1', 42: '1.21.2–1.21.3', 46: '1.21.4' };
const cut = (t, n = 700) => { t = String(t || '').replace(/\r/g, '').trim(); return t.length > n ? t.slice(0, n).trim() + '…' : t; };
// текст из JSON-описания пака (строка, объект или список компонентов), без цветовых кодов §
function flatText(c) {
  if (c == null) return '';
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(flatText).join('');
  return String(c.text || '') + flatText(c.extra);
}
function readModDetails(file) {
  const d = {};
  try {
    const zip = new AdmZip(file);
    const fab = zip.getEntry('fabric.mod.json') || zip.getEntry('quilt.mod.json');
    if (fab) {
      const j = JSON.parse(fab.getData().toString('utf8').replace(/^\uFEFF/, ''));
      const q = j.quilt_loader && j.quilt_loader.metadata;
      const meta = q || j;
      d.loader = q ? 'Quilt' : 'Fabric';
      d.id = (q ? j.quilt_loader.id : j.id) || '';
      d.name = meta.name || d.id;
      d.version = (q ? j.quilt_loader.version : j.version) || '';
      const au = meta.authors || meta.contributors || [];
      d.authors = (Array.isArray(au) ? au : Object.keys(au)).map((a) => (typeof a === 'string' ? a : a.name)).filter(Boolean);
      d.description = cut(meta.description);
      d.license = [].concat(meta.license || []).join(', ');
      const c = meta.contact || {};
      d.homepage = c.homepage || c.sources || '';
      const dep = (q ? j.quilt_loader.depends : j.depends) || {};
      const mc = q ? (dep.find && dep.find((x) => (x.id || x) === 'minecraft')) : dep.minecraft;
      if (mc) d.mcRange = [].concat(typeof mc === 'object' && !Array.isArray(mc) ? (mc.versions || '') : mc).join(' или ');
      return d;
    }
    const toml = zip.getEntry('META-INF/neoforge.mods.toml') || zip.getEntry('META-INF/mods.toml');
    if (toml) {
      const t = toml.getData().toString('utf8');
      d.loader = zip.getEntry('META-INF/neoforge.mods.toml') ? 'NeoForge' : 'Forge';
      const g = (k) => { const r = t.match(new RegExp('^\\s*' + k + "\\s*=\\s*(?:'''([\\s\\S]*?)'''|\"\"\"([\\s\\S]*?)\"\"\"|[\"']([^\"']*)[\"'])", 'm')); return r ? (r[1] ?? r[2] ?? r[3] ?? '') : ''; };
      d.id = g('modId'); d.name = g('displayName') || d.id; d.version = g('version');
      if (/\$\{/.test(d.version)) {
        const mf = zip.getEntry('META-INF/MANIFEST.MF');
        const r = mf && mf.getData().toString('utf8').match(/Implementation-Version:\s*(\S+)/);
        d.version = r ? r[1] : '';
      }
      d.authors = g('authors') ? g('authors').split(/\s*,\s*/) : [];
      d.description = cut(g('description'));
      d.license = g('license');
      d.homepage = g('displayURL');
      return d;
    }
    const old = zip.getEntry('mcmod.info');
    if (old) {
      let j = JSON.parse(old.getData().toString('utf8').replace(/^\uFEFF/, ''));
      j = (Array.isArray(j) ? j : j.modList || [j])[0] || {};
      d.loader = 'Forge';
      d.id = j.modid || ''; d.name = j.name || d.id; d.version = j.version || '';
      d.authors = [].concat(j.authorList || j.authors || []);
      d.description = cut(j.description); d.homepage = j.url || '';
      if (j.mcversion) d.mcRange = j.mcversion;
    }
  } catch (e) { /* нестандартный jar — покажем только данные файла */ }
  return d;
}
function readPackDetails(full, isDir) {
  const d = {};
  try {
    let mcmeta = null;
    if (isDir) { const f = path.join(full, 'pack.mcmeta'); if (exists(f)) mcmeta = fs.readFileSync(f, 'utf8'); }
    else { const e = new AdmZip(full).getEntry('pack.mcmeta'); if (e) mcmeta = e.getData().toString('utf8'); }
    if (mcmeta) {
      const p = (JSON.parse(mcmeta.replace(/^\uFEFF/, '')).pack) || {};
      d.description = cut(flatText(p.description).replace(/§./g, ''));
      const f = p.pack_format != null ? p.pack_format : p.min_format;
      if (f != null) d.packFormat = f + (PACK_FORMATS[f] ? ` (${PACK_FORMATS[f]})` : '');
    }
  } catch (e) { /* без pack.mcmeta или битый — это нормально для шейдеров */ }
  return d;
}
function dirSizeCapped(dir, cap = 20000) {
  let total = 0, n = 0;
  const walk = (p) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      if (++n > cap) return;
      const f = path.join(p, e.name);
      if (e.isDirectory()) walk(f); else { try { total += fs.statSync(f).size; } catch (x) { /* пропускаем */ } }
    }
  };
  try { walk(dir); } catch (e) { /* пропускаем */ }
  return total;
}
ipcMain.handle('content:info', async (_e, { sel, type, file }) => {
  try {
    const full = safeContentFile(sel, type, file);
    const st = fs.statSync(full);
    const isDir = st.isDirectory();
    const clean = file.replace(/\.disabled$/i, '');
    const info = {
      type, file, path: full, enabled: !/\.disabled$/i.test(file), isDir,
      size: isDir ? dirSizeCapped(full) : st.size, modified: st.mtimeMs,
      details: type === 'mod' ? (st.size < 120 * 1024 * 1024 ? readModDetails(full) : {}) : readPackDetails(full, isDir),
      remote: null,
    };
    // откуда проект: сначала из манифеста установки, потом по хэшу файла в Modrinth
    for (const [key, v] of Object.entries(readManifest(useGameDir(sel)))) {
      if (v.type === type && v.file === clean) {
        const i = key.indexOf(':'); info.remote = { source: key.slice(0, i), id: key.slice(i + 1) };
        break;
      }
    }
    if ((!info.remote || info.remote.source === 'inside') && !isDir && st.size < 300 * 1024 * 1024) {
      try {
        const ck = `${full}|${st.mtimeMs}|${st.size}`;
        if (!sha1Cache.has(ck)) sha1Cache.set(ck, await sha1File(full));
        const h = sha1Cache.get(ck);
        if (!mrHashCache.has(h) || mrHashCache.get(h) === undefined) {
          const r = await fetch(`${MR}/version_file/${h}?algorithm=sha1`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) });
          if (r.ok) mrHashCache.set(h, (await r.json()).project_id || null);
          else if (r.status === 404) mrHashCache.set(h, null);
        }
        if (mrHashCache.get(h)) info.remote = { source: 'modrinth', id: mrHashCache.get(h) };
      } catch (e) { /* нет сети — обойдёмся данными из файла */ }
    }
    if (info.remote) {
      const { source, id } = info.remote;
      info.remote.url = source === 'modrinth' ? `https://modrinth.com/project/${encodeURIComponent(id)}` : source === 'curseforge' ? `https://www.curseforge.com/projects/${encodeURIComponent(id)}` : null;
      if (source !== 'modrinth' && source !== 'curseforge') info.remote = null;
    }
    return { ok: true, info };
  } catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
});
ipcMain.handle('content:toggle', (_e, { sel, type, file }) => {
  try {
    const from = safeContentFile(sel, type, file);
    const to = /\.disabled$/i.test(file) ? from.replace(/\.disabled$/i, '') : from + '.disabled';
    if (exists(to)) throw new Error('Файл с таким именем уже есть');
    fs.renameSync(from, to);
    return { ok: true, file: path.basename(to) };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('content:delete', (_e, { sel, type, file }) => {
  try { fs.rmSync(safeContentFile(sel, type, file), { recursive: true, force: true }); return { ok: true }; }
  catch (e) { return { ok: false, error: String(e.message || e) }; }
});
ipcMain.handle('content:add', async (_e, { sel, type }) => {
  try {
    const exts = type === 'mod' ? ['jar'] : ['zip'];
    const r = await dialog.showOpenDialog(win, { title: 'Выбери файлы', filters: [{ name: type === 'mod' ? 'Моды (.jar)' : 'Архивы (.zip)', extensions: exts }], properties: ['openFile', 'multiSelections'] });
    if (r.canceled || !r.filePaths.length) return { ok: true, added: 0 };
    const dir = path.join(useGameDir(sel), CONTENT_SUB[type]);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of r.filePaths) fs.copyFileSync(f, path.join(dir, path.basename(f)));
    return { ok: true, added: r.filePaths.length };
  } catch (e) { return { ok: false, error: String(e.message || e) }; }
});

// ───────────────────────── Что уже установлено в версии ─────────────────────────
// Манифест в папке версии: «источник:id проекта» → файл. Плюс для Modrinth опознаём и старые файлы по sha1.
const MANIFEST = 'rubix-installed.json';
function readManifest(base) {
  try { return JSON.parse(fs.readFileSync(path.join(base, MANIFEST), 'utf8')); } catch (e) { return {}; }
}
function recordInstalled(base, entries) {
  if (!entries.length) return;
  const m = readManifest(base);
  for (const e of entries) m[e.key] = { type: e.type, file: e.file };
  try { fs.writeFileSync(path.join(base, MANIFEST), JSON.stringify(m, null, 1)); } catch (e) { console.warn('manifest', e.message); }
}
const crypto = require('crypto');
const sha1Cache = new Map();   // path|mtime|size → sha1
const mrHashCache = new Map(); // sha1 → project_id | null
function sha1File(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha1');
    fs.createReadStream(file).on('data', (d) => h.update(d)).on('error', reject).on('end', () => resolve(h.digest('hex')));
  });
}
ipcMain.handle('projects:installed', async (_e, { dest, type }) => {
  try {
    const sub = TARGET_DIR[type];
    if (!sub) return { ok: true, keys: [] };
    const base = gameDir(dest); // без побочных эффектов: просто смотрим, что лежит на диске
    const dir = path.join(base, sub);
    if (!exists(dir)) return { ok: true, keys: [] };
    const names = fs.readdirSync(dir).filter((n) => !n.startsWith('.'));
    const have = new Set(names.map((n) => n.replace(/\.disabled$/i, '')));
    const keys = new Set();
    // 1. манифест
    for (const [key, v] of Object.entries(readManifest(base))) if (v.type === type && have.has(v.file)) keys.add(key);
    // 2. Modrinth по хэшу файла (находит и то, что ставили руками или старой версией лаунчера)
    const files = [];
    for (const n of names) {
      const full = path.join(dir, n);
      let st; try { st = fs.statSync(full); } catch (e) { continue; }
      if (!st.isFile() || st.size > 300 * 1024 * 1024) continue;
      const ck = `${full}|${st.mtimeMs}|${st.size}`;
      if (!sha1Cache.has(ck)) { try { sha1Cache.set(ck, await sha1File(full)); } catch (e) { continue; } }
      files.push(sha1Cache.get(ck));
    }
    const unknown = [...new Set(files)].filter((h) => !mrHashCache.has(h));
    if (unknown.length) {
      try {
        const r = await fetch(`${MR}/version_files`, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json' }, body: JSON.stringify({ hashes: unknown, algorithm: 'sha1' }), signal: AbortSignal.timeout(6000) });
        if (r.ok) {
          const j = await r.json();
          for (const h of unknown) mrHashCache.set(h, j[h] ? j[h].project_id : null);
        }
      } catch (e) { /* нет сети — остаёмся на манифесте */ }
    }
    for (const h of files) { const id = mrHashCache.get(h); if (id) keys.add('modrinth:' + id); }
    return { ok: true, keys: [...keys] };
  } catch (e) { return { ok: false, error: String(e.message || e), keys: [] }; }
});

// --- установка Modrinth ---
// Quilt умеет запускать моды Fabric, а большинство модов в каталогах помечено только как Fabric.
// Поэтому для Quilt сначала ищем файл с пометкой Quilt, а если его нет, берём Fabric-версию.
const loaderFallbacks = (loader) => (loader === 'quilt' ? ['quilt', 'fabric'] : [loader]);
async function mrPickVersion(projectId, type, mc, loader) {
  const tryLoaders = type === 'mod' && loader ? loaderFallbacks(loader) : [null];
  for (const l of tryLoaders) {
    const p = new URLSearchParams();
    if (mc) p.set('game_versions', JSON.stringify([mc]));
    if (l) p.set('loaders', JSON.stringify([l]));
    const versions = await getJSON(`${MR}/project/${projectId}/version?${p}`);
    if (versions.length) return versions[0];
  }
  throw new Error(`Для ${mc || 'выбранных параметров'} нет подходящего файла`);
}
async function mrInstallFile(version, destDir, got, tracker) {
  const f = version.files.find((x) => x.primary) || version.files[0];
  const dest = path.join(destDir, f.filename);
  if (!net.okSize(dest, f.size)) {
    tracker.addTotal(f.size, 1);
    tracker.setFile(f.filename);
    await download(f.url, dest, { sha1: f.hashes && f.hashes.sha1, tracker });
    tracker.fileDone();
  }
  got.push({ name: f.filename, path: dest, projectId: version.project_id });
  return dest;
}
async function mrInstallMod(projectId, mc, loader, destDir, visited, got, tracker) {
  if (visited.has(projectId)) return;
  visited.add(projectId);
  const v = await mrPickVersion(projectId, 'mod', mc, loader);
  await mrInstallFile(v, destDir, got, tracker);
  for (const d of v.dependencies || []) {
    if (d.dependency_type === 'required' && d.project_id) {
      try {
        await mrInstallMod(d.project_id, mc, loader, destDir, visited, got, tracker);
      } catch (e) {
        got.push({ name: 'зависимость ' + d.project_id + ' не установлена: ' + e.message, path: null, warn: true });
      }
    }
  }
}
function extractZipSmart(zipPath, targetDir) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries().filter((e) => !e.entryName.startsWith('__MACOSX'));
  const tops = new Set(entries.map((e) => e.entryName.split('/')[0]));
  const base = tops.size === 1 && entries.some((e) => e.entryName.includes('/')) ? targetDir : path.join(targetDir, path.basename(zipPath, '.zip'));
  for (const e of entries) {
    if (e.isDirectory) continue;
    const dest = safeJoin(base, e.entryName);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, e.getData());
  }
}
// Скачивание файла сборки: все ссылки из манифеста, зеркала CDN CurseForge, затем поиск файла на Modrinth по хэшу
const cdnAlt = (u) => {
  const m = /^https?:\/\/(?:edge|mediafilez)\.forgecdn\.net\/(.+)$/i.exec(u);
  return m ? ['https://mediafilez.forgecdn.net/' + m[1], 'https://edge.forgecdn.net/' + m[1]] : [];
};
async function fetchPackFile(f, dest, tracker) {
  const sha1 = f.hashes && f.hashes.sha1;
  const urls = [...new Set((f.downloads || []).flatMap((u) => [u, ...cdnAlt(u)]))];
  let err = new Error('в манифесте нет ссылок для скачивания');
  for (const u of urls) {
    try { await download(u, dest, { sha1, tracker }); return; } catch (e) { if (e.cancelled) throw e; err = e; }
  }
  if (sha1) {
    try {
      const v = await getJSON(`https://api.modrinth.com/v2/version_file/${sha1}?algorithm=sha1`);
      const pf = (v.files || []).find((x) => x.hashes && x.hashes.sha1 === sha1);
      if (pf) { await download(pf.url, dest, { sha1, tracker }); return; }
    } catch (e) { if (e.cancelled) throw e; }
  }
  throw err;
}
// Перед запуском сборки: докачиваем повреждённые файлы и моды, которые не скачались при установке.
// Моды, которые игрок удалил сам, не трогаем.
async function verifyPackFiles(dir, tracker) {
  const idxFile = path.join(dir, 'pack-files.json');
  if (!exists(idxFile)) return [];
  const list = JSON.parse(fs.readFileSync(idxFile, 'utf8'));
  const instFile = path.join(dir, 'instance.json');
  const inst = JSON.parse(fs.readFileSync(instFile, 'utf8'));
  const missing = new Set(inst.missing || []);
  const bad = list.filter((f) => { const d = safeJoin(dir, f.path); return exists(d) ? !net.okSize(d, f.fileSize) : missing.has(f.path); });
  if (!bad.length) return [];
  tracker.setStage(`Докачиваю моды сборки (${bad.length})`);
  const still = [];
  await pool(bad, 8, async (f) => {
    try { await fetchPackFile(f, safeJoin(dir, f.path), tracker); missing.delete(f.path); }
    catch (e) { if (e.cancelled) throw e; still.push(f); pushLog(`[RUBIX] Не скачался файл сборки ${f.path}: ${e.message}${f.downloads && f.downloads[0] ? '. Ссылка: ' + f.downloads[0] : ''}`); }
  });
  inst.missing = [...missing];
  if (!inst.missing.length) delete inst.missing;
  fs.writeFileSync(instFile, JSON.stringify(inst, null, 2));
  return still;
}
// Общие шаги установки сборки (Modrinth .mrpack и CurseForge .zip)
async function downloadPackFiles(dir, files, tracker) {
  const failed = [];
  await pool(files, 16, async (f) => {
    await net.ctl.gate();
    const dest = safeJoin(dir, f.path);
    if (!net.okSize(dest, f.fileSize)) {
      tracker.setFile(path.basename(f.path));
      try { await fetchPackFile(f, dest, tracker); } catch (e) { if (e.cancelled) throw e; failed.push({ path: f.path, error: e.message, url: f.manual || (f.downloads || [])[0] }); }
    }
    tracker.fileDone();
  });
  return failed;
}
function copyOverrides(zip, dir, folders) {
  const extra = [];
  for (const folder of folders) { // сначала общие файлы, затем клиентские: они перезаписывают общие
    const pre = folder.replace(/\/+$/, '') + '/';
    for (const e of zip.getEntries()) {
      if (e.isDirectory || !e.entryName.startsWith(pre)) continue;
      const rel = e.entryName.slice(pre.length);
      if (!rel) continue;
      const dest = safeJoin(dir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, e.getData());
      extra.push(rel);
    }
  }
  return extra;
}
// Список файлов нужен для проверки и докачки перед запуском; instance.json описывает саму сборку
function writePackMeta({ dir, id, name, mc, loader, loaderVersion, files, extra, failed, desc }) {
  fs.writeFileSync(path.join(dir, 'pack-files.json'), JSON.stringify(files.map((f) => ({ path: f.path, fileSize: f.fileSize, hashes: f.hashes, downloads: f.downloads })), null, 2));
  const modCount = [...files.map((f) => f.path), ...extra].filter((p) => /^mods\/[^/]+\.jar$/i.test(p)).length;
  const inst = { id, name, mc, loader, loaderVersion, jvmArgs: autoJvmArgs({ mc, loader, mods: modCount }), ram: autoRamMb(modCount) };
  if (desc) inst.description = String(desc).slice(0, 2000);
  if (failed.length) inst.missing = failed.map((x) => x.path);
  fs.writeFileSync(path.join(dir, 'instance.json'), JSON.stringify(inst, null, 2));
  inst.failed = failed;
  return inst;
}
const packResult = (inst) => {
  const warn = (inst.failed || []).map((x) => ({ name: `не скачался: ${path.basename(x.path)}${x.url ? ' (' + x.url + ')' : ''}`, path: null, warn: true }));
  delete inst.failed;
  return { ok: true, instance: inst, files: [{ name: inst.name }, ...warn] };
};

async function installMrpack(file, fallbackName, tracker) {
  const zip = new AdmZip(file);
  const idxEntry = zip.getEntry('modrinth.index.json');
  if (!idxEntry) throw new Error('Это не .mrpack: нет modrinth.index.json');
  const index = JSON.parse(idxEntry.getData().toString('utf8'));
  const deps = index.dependencies || {};
  const loader = deps['fabric-loader'] ? 'fabric' : deps['forge'] ? 'forge' : deps['neoforge'] ? 'neoforge' : deps['quilt-loader'] ? 'quilt' : 'vanilla';
  const loaderVersion = deps['fabric-loader'] || deps['quilt-loader'] || deps['forge'] || deps['neoforge'] || null;
  const name = index.name || fallbackName;
  const id = slug(name) + '-' + Date.now().toString(36);
  const dir = path.join(INSTANCES, id);
  fs.mkdirSync(dir, { recursive: true });

  const files = (index.files || []).filter((f) => !(f.env && f.env.client === 'unsupported'));
  tracker.setStage(`Скачиваю сборку «${name}»`);
  tracker.addTotal(files.reduce((s, f) => s + (f.fileSize || 0), 0), files.length);
  const failed = await downloadPackFiles(dir, files, tracker);
  tracker.setStage('Копирую настройки сборки', { indeterminate: true });
  const extra = copyOverrides(zip, dir, ['overrides', 'client-overrides']);
  return writePackMeta({ dir, id, name, mc: deps.minecraft, loader, loaderVersion, files, extra, failed, desc: index.summary });
}

// ───────────── Сборки CurseForge (manifest.json + overrides) ─────────────
const cfUrls = (f) => {
  const id = f.id, n = encodeURIComponent(f.fileName), dir = `${Math.floor(id / 1000)}/${id % 1000}`;
  // downloadUrl пуст у модов с запретом сторонней раздачи, поэтому добавляем CDN и прямую ссылку сайта
  return [f.downloadUrl, `https://edge.forgecdn.net/files/${dir}/${n}`, `https://mediafilez.forgecdn.net/files/${dir}/${n}`, `https://www.curseforge.com/api/v1/mods/${f.modId}/files/${id}/download`].filter(Boolean);
};
const cfSha1 = (f) => ((f.hashes || []).find((x) => x.algo === 1) || {}).value;
async function cfPost(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { ...cfHeaders(), 'Content-Type': 'application/json', 'User-Agent': UA }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`CurseForge ответил HTTP ${r.status}`);
  return (await r.json()).data || [];
}
async function cfPickPackFile(modId, mc) {
  const p = new URLSearchParams({ pageSize: '30' });
  if (mc) p.set('gameVersion', mc);
  const r = await getJSON(`${CF}/mods/${modId}/files?${p}`, cfHeaders());
  const list = (r.data || []).filter((x) => !x.isServerPack);
  const pick = list.find((x) => x.releaseType === 1) || list[0];
  if (!pick) throw new Error(`У сборки нет подходящего файла${mc ? ' для ' + mc : ''}`);
  return pick;
}
const CF_PACK_DIR = { 12: 'resourcepacks', 6552: 'shaderpacks', 6945: 'datapacks' }; // всё остальное: в mods
const CF_WEB = { 6: 'mc-mods', 12: 'texture-packs', 6552: 'shaders' };
async function installCfPack(file, fallbackName, tracker) {
  const zip = new AdmZip(file);
  const me = zip.getEntry('manifest.json');
  if (!me) throw new Error('Это не сборка CurseForge: в архиве нет manifest.json');
  const man = JSON.parse(me.getData().toString('utf8').replace(/^\uFEFF/, ''));
  if (man.manifestType && man.manifestType !== 'minecraftModpack') throw new Error('Это не сборка Minecraft');
  const mc = man.minecraft && man.minecraft.version;
  if (!mc) throw new Error('В manifest.json нет версии Minecraft');
  const mls = (man.minecraft.modLoaders || []);
  const ml = mls.find((x) => x.primary) || mls[0];
  const mm = ml && /^(forge|neoforge|fabric|quilt)-(.+)$/i.exec(ml.id);
  const loader = mm ? mm[1].toLowerCase() : 'vanilla';
  const loaderVersion = mm ? mm[2] : null;
  const name = man.name || fallbackName;
  const id = slug(name) + '-' + Date.now().toString(36);
  const dir = path.join(INSTANCES, id);
  fs.mkdirSync(dir, { recursive: true });

  const entries = (man.files || []).filter((x) => x && x.projectID && x.fileID);
  tracker.setStage(`Получаю список модов «${name}»`, { indeterminate: true });
  const fileInfo = new Map(), modInfo = new Map();
  const chunks = (arr, n) => { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; };
  for (const ch of chunks(entries.map((x) => x.fileID), 50)) (await cfPost(`${CF}/mods/files`, { fileIds: ch })).forEach((x) => fileInfo.set(x.id, x));
  for (const ch of chunks([...new Set(entries.map((x) => x.projectID))], 50)) (await cfPost(`${CF}/mods`, { modIds: ch })).forEach((x) => modInfo.set(x.id, x));

  const files = [], failed = [];
  for (const x of entries) {
    const fi = fileInfo.get(x.fileID), mod = modInfo.get(x.projectID);
    if (!fi) { failed.push({ path: `mods/${mod ? mod.slug : x.projectID}-${x.fileID}.jar`, error: 'файл удалён из CurseForge', url: mod && mod.links && mod.links.websiteUrl }); continue; }
    const cls = mod && mod.classId;
    const sha1 = cfSha1(fi);
    files.push({
      path: `${CF_PACK_DIR[cls] || 'mods'}/${fi.fileName}`, fileSize: fi.fileLength, hashes: sha1 ? { sha1 } : {}, downloads: cfUrls(fi),
      manual: mod ? `https://www.curseforge.com/minecraft/${CF_WEB[cls] || 'mc-mods'}/${mod.slug}/files/${fi.id}` : undefined,
    });
  }
  tracker.setStage(`Скачиваю сборку «${name}»`);
  tracker.addTotal(files.reduce((s, f) => s + (f.fileSize || 0), 0), files.length);
  failed.push(...await downloadPackFiles(dir, files, tracker));
  tracker.setStage('Копирую настройки сборки', { indeterminate: true });
  const extra = copyOverrides(zip, dir, [man.overrides || 'overrides']);
  return writePackMeta({ dir, id, name, mc, loader, loaderVersion, files, extra, failed });
}

ipcMain.handle('projects:install', async (_e, q) => {
  // q: { source, id, type, mc, loader, world, selection }
  try {
    const sel = q.selection || { kind: 'vanilla' };
    const base = useGameDir(q.dest || sel);
    needSpace({ modpack: 1.5 * GB, map: 0.3 * GB }[q.type] || 0.1 * GB);
    const got = [];
    const tracker = net.createTracker((p) => send('install:progress', p));
    tracker.setStage('Устанавливаю', { indeterminate: true });
    const tmp = path.join(ROOT, 'tmp');
    fs.mkdirSync(tmp, { recursive: true });

    // ── OptiFine: ставится как мод в Forge-профиль выбранной версии ──
    if (q.source === 'optifine') {
      const target = q.dest || sel;
      let loaderOf = target.kind;
      if (target.kind === 'instance') { try { loaderOf = resolveSelection(target).loader; } catch (e) { loaderOf = 'vanilla'; } }
      if (loaderOf !== 'forge') throw new Error('OptiFine в этом лаунчере ставится как мод для Forge. Выбери версию на Forge (или сборку на Forge) и повтори установку.');
      const dl = await optifine.resolveDownload(q.id);
      tracker.setStage('Скачиваю OptiFine');
      const out = await web.downloadFile(dl.url, path.join(base, 'mods'), { referer: dl.referer, tracker, pickName: () => q.id.replace(/^preview_/i, '') });
      recordInstalled(base, [{ key: 'optifine:' + q.id, type: 'optifine', file: out.name }]);
      return { ok: true, files: [{ name: out.name }] };
    }

    // ── Minecraft Inside ──
    if (q.source === 'inside') {
      if (q.type === 'modpack') throw new Error('Сборки с Minecraft Inside ставятся вручную: открой страницу проекта.');
      const d = await inside.details(q.id);
      if (!d.files.length) throw new Error('Не нашёл файлов для скачивания на странице проекта.');
      const loader = q.type === 'mod' ? q.loader : null;
      const f = inside.pick(d.files, { mc: q.mc, loader });
      if (!f) throw new Error(`На Minecraft Inside нет файла для ${q.mc || 'выбранной версии'}${loader ? ' (' + loader + ')' : ''}. Есть: ${d.files.map((x) => x.label).slice(0, 4).join('; ')}`);
      tracker.setStage('Скачиваю ' + (d.title || 'файл'));
      const ext = { mod: '.jar', resourcepack: '.zip', shader: '.zip', map: '.zip' }[q.type] || '.zip';
      let got;
      try {
        got = await web.downloadFile(f.url, tmp, {
          referer: inside.BASE + '/' + q.id, tracker,
          pickName: (n) => (/\.(jar|zip|rar|mrpack)$/i.test(n) ? n : slug(d.title || 'file') + ext),
        });
      } catch (e) {
        if (e.cancelled) throw e;
        throw new Error(`${e.message}. Скачай вручную: ${inside.BASE}/${q.id}`);
      }
      let finalName = got.name;
      if (q.type === 'map') {
        tracker.setStage('Распаковываю карту', { indeterminate: true });
        extractZipSmart(got.path, path.join(base, 'saves'));
        try { fs.unlinkSync(got.path); } catch (e) {}
        return { ok: true, files: [{ name: finalName }] };
      }
      const dir = path.join(base, TARGET_DIR[q.type]);
      fs.mkdirSync(dir, { recursive: true });
      if (q.type === 'mod' && /\.zip$/i.test(got.name)) {
        // некоторые моды лежат в архиве — достаём из него jar
        const jars = new AdmZip(got.path).getEntries().filter((e) => !e.isDirectory && /\.jar$/i.test(e.entryName));
        if (!jars.length) throw new Error('В архиве нет файла мода (.jar). Скачай и установи его вручную.');
        for (const e of jars) fs.writeFileSync(path.join(dir, path.basename(e.entryName)), e.getData());
        finalName = path.basename(jars[0].entryName);
      } else {
        fs.copyFileSync(got.path, path.join(dir, finalName));
      }
      try { fs.unlinkSync(got.path); } catch (e) {}
      recordInstalled(base, [{ key: 'inside:' + q.id, type: q.type, file: finalName }]);
      return { ok: true, files: [{ name: finalName }] };
    }

    if (q.source === 'modrinth') {
      if (q.type === 'mod') {
        await mrInstallMod(q.id, q.mc, q.loader, path.join(base, 'mods'), new Set(), got, tracker);
      } else if (q.type === 'resourcepack' || q.type === 'shader') {
        const v = await mrPickVersion(q.id, q.type, q.mc, null);
        await mrInstallFile(v, path.join(base, TARGET_DIR[q.type]), got, tracker);
      } else if (q.type === 'datapack') {
        if (!q.world) throw new Error('Выбери мир для датапака');
        const v = await mrPickVersion(q.id, q.type, q.mc, null);
        await mrInstallFile(v, path.join(base, 'saves', q.world, 'datapacks'), got, tracker);
      } else if (q.type === 'modpack') {
        const v = await mrPickVersion(q.id, q.type, q.mc || null, null);
        const f = v.files.find((x) => x.primary) || v.files[0];
        const tmpFile = path.join(tmp, f.filename);
        tracker.setStage('Скачиваю файл сборки');
        tracker.addTotal(f.size, 1);
        await download(f.url, tmpFile, { sha1: f.hashes && f.hashes.sha1, tracker });
        const inst = await installMrpack(tmpFile, v.name, tracker);
        fs.unlinkSync(tmpFile);
        return packResult(annotateInst(inst, q.meta));
      }
      if (TARGET_DIR[q.type]) recordInstalled(base, got.filter((g) => g.projectId && g.path).map((g) => ({ key: 'modrinth:' + g.projectId, type: q.type, file: path.basename(g.path) })));
      return { ok: true, files: got };
    }

    // CurseForge
    const h = cfHeaders();
    if (q.type === 'modpack') {
      const pf = await cfPickPackFile(q.id, q.mc || null);
      const tmpFile = path.join(tmp, pf.fileName);
      tracker.setStage('Скачиваю файл сборки');
      tracker.addTotal(pf.fileLength, 1);
      await fetchPackFile({ downloads: cfUrls(pf), hashes: { sha1: cfSha1(pf) } }, tmpFile, tracker);
      const inst = await installCfPack(tmpFile, pf.displayName || 'CurseForge', tracker);
      try { fs.unlinkSync(tmpFile); } catch (e) { /* не страшно */ }
      return packResult(annotateInst(inst, q.meta));
    }
    // для Quilt сначала ищем файл с пометкой Quilt, потом Fabric
    const cfTypes = q.type === 'mod' && q.loader && CF_LOADER[q.loader] ? loaderFallbacks(q.loader).map((l) => CF_LOADER[l]) : [null];
    let f = null;
    for (const t of cfTypes) {
      const p = new URLSearchParams({ pageSize: '1' });
      if (q.mc) p.set('gameVersion', q.mc);
      if (t) p.set('modLoaderType', String(t));
      const r = await getJSON(`${CF}/mods/${q.id}/files?${p}`, h);
      if (r.data[0]) { f = r.data[0]; break; }
    }
    if (!f) throw new Error(`Для ${q.mc || 'выбранных параметров'} нет подходящего файла`);
    const url = f.downloadUrl || `https://www.curseforge.com/api/v1/mods/${q.id}/files/${f.id}/download`;
    if (q.type === 'map') {
      const z = path.join(tmp, f.fileName);
      tracker.setStage('Скачиваю карту'); tracker.addTotal(f.fileLength, 1);
      await download(url, z, { tracker });
      tracker.setStage('Распаковываю карту', { indeterminate: true });
      extractZipSmart(z, path.join(base, 'saves'));
      fs.unlinkSync(z);
      return { ok: true, files: [{ name: f.fileName }] };
    }
    const dest =
      q.type === 'datapack'
        ? path.join(base, 'saves', q.world || '', 'datapacks', f.fileName)
        : path.join(base, TARGET_DIR[q.type], f.fileName);
    if (q.type === 'datapack' && !q.world) throw new Error('Выбери мир для датапака');
    tracker.setStage('Скачиваю ' + f.fileName); tracker.addTotal(f.fileLength, 1);
    await download(url, dest, { tracker });
    if (TARGET_DIR[q.type]) recordInstalled(base, [{ key: 'curseforge:' + q.id, type: q.type, file: f.fileName }]);
    return { ok: true, files: [{ name: f.fileName }] };
  } catch (e) {
    if (e.cancelled || net.ctl.cancelled) return { ok: false, cancelled: true, error: 'Загрузка отменена' };
    return failOf(e);
  }
});
