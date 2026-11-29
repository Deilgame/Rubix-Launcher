// RUBIX Launcher 1.3.3
'use strict';
// Каталог Minecraft Inside (minecraft-inside.ru): моды, карты, текстуры, шейдеры, сборки.
// У сайта нет API, поэтому читаем HTML. Разбор сделан «мягким» — по ссылкам на проекты, а не по вёрстке,
// чтобы мелкие правки дизайна сайта его не ломали.
const web = require('./web');

const BASE = 'https://minecraft-inside.ru';
const SECTION = { mod: 'mods', resourcepack: 'textures', map: 'maps', shader: 'shaders', modpack: 'modpacks' };
const SECTION_TYPE = Object.fromEntries(Object.entries(SECTION).map(([t, s]) => [s, t]));
const PER_PAGE = 20; // как PAGE_SIZE в интерфейсе: число страниц считаем в этих единицах

const ENT = { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', laquo: '«', raquo: '»', mdash: '—', ndash: '–', hellip: '…' };
const strip = (h) =>
  String(h)
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] || m)
    .replace(/\s+/g, ' ')
    .trim();

const absolutize = (u) => (/^https?:/i.test(u) ? u : u.startsWith('//') ? 'https:' + u : BASE + (u.startsWith('/') ? '' : '/') + u);

// «Create [1.21.1] [1.20.1]» → { title: 'Create', versions: ['1.21.1','1.20.1'] }
function splitTitle(raw) {
  const versions = [];
  const title = raw.replace(/\[([^\]]+)\]/g, (_, v) => { versions.push(v.trim()); return ' '; }).replace(/\s+/g, ' ').trim();
  return { title: title || raw, versions };
}

// Страница сайта содержит не только список проектов: в меню, шапке, подвале и сайдбарах тоже есть ссылки
// на моды (Forge, Fabric, Sodium, JEI…). Раньше они попадали в выдачу «пустыми» карточками. Оставляем
// только основную часть страницы.
function blank(html, re) { return html.replace(re, (m) => ' '.repeat(m.length)); } // длину сохраняем, чтобы индексы не плыли
function mainContent(html) {
  let h = html;
  h = blank(h, /<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<select[\s\S]*?<\/select>/gi);
  h = blank(h, /<(nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi);
  // меню/сайдбары/виджеты по классам и id (DLE и похожие движки): блок вырезаем целиком, учитывая вложенность div/ul
  const KILL = /(?:class|id)=["'](?:[^"']*\s)?(?:nav|navbar|menu|mainmenu|topmenu|top-menu|sidebar|side-box|sidebox|widget|popup|dropdown|breadcrumbs?|speedbar|tags-cloud|tag-cloud)(?:\s[^"']*)?["']/i;
  const openRe = /<(div|ul|ol|section|table)\b[^>]*>/gi;
  let m;
  const cuts = [];
  while ((m = openRe.exec(h))) {
    if (!KILL.test(m[0])) continue;
    const tag = m[1].toLowerCase();
    const tokRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tokRe.lastIndex = m.index;
    let depth = 0, t, end = -1;
    while ((t = tokRe.exec(h))) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) { end = tokRe.lastIndex; break; }
    }
    if (end > 0 && end - m.index < 60000) { cuts.push([m.index, end]); openRe.lastIndex = end; }
  }
  for (const [a, b] of cuts) h = h.slice(0, a) + ' '.repeat(b - a) + h.slice(b);
  // если есть явный контейнер контента — читаем только его
  const dle = /<div\b[^>]*id=["']dle-content["'][^>]*>/i.exec(h);
  if (dle) h = ' '.repeat(dle.index) + h.slice(dle.index);
  return h;
}

function parseList(rawHtml, wantType) {
  const full = String(rawHtml);
  let html = mainContent(full);
  let hits = parseCards(html, wantType);
  // подстраховка: если «чистка» съела всё (сайт сменил вёрстку), берём страницу целиком, но с фильтром качества
  if (!hits.length) hits = parseCards(blank(full, /<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi), wantType);
  if (!hits.length) hits = parseCards(html, wantType, true); // совсем без признаков карточек: лучше показать хоть что-то, чем пустой экран
  return { hits, maxPage: pageCount(full) };
}

function pageCount(html) {
  let maxPage = 1;
  for (const x of html.matchAll(/\/page\/(\d+)\//g)) maxPage = Math.max(maxPage, +x[1]);
  for (const x of html.matchAll(/search_start=(\d+)/g)) maxPage = Math.max(maxPage, +x[1]);
  return maxPage;
}

const IMG_RE = /<img\b[^>]*?(?:data-src|data-original|data-lazy-src|data-lazy|src)=["']([^"']+\.(?:jpe?g|png|webp|gif)[^"']*)["']|url\(["']?([^"')]+\.(?:jpe?g|png|webp|gif)[^"')]*)["']?\)/gi;

function parseCards(html, wantType, loose) {
  const re = /<a\b[^>]*href=["']((?:https?:\/\/(?:www\.)?minecraft-inside\.ru)?\/(mods|maps|textures|modpacks|shaders)\/(\d+)-[^"']*?\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const found = new Map(); // id → { section, href, idx, end, title, count, heading }
  let m;
  while ((m = re.exec(html))) {
    const [, href, section, id, inner] = m;
    const text = strip(inner);
    // ссылка-заголовок: прямо перед ней открыт h1–h4 (или сама ссылка внутри заголовка)
    const heading = /<h[1-4]\b[^>]*>\s*(?:<[^>]+>\s*)*$/i.test(html.slice(Math.max(0, m.index - 160), m.index));
    const cur = found.get(id);
    if (!cur) {
      found.set(id, { id, section, href, idx: m.index, end: re.lastIndex, title: text.length > 1 ? text : '', count: 1, heading, starts: [m.index] });
    } else {
      cur.count++; cur.starts.push(m.index);
      // если эта ссылка — заголовок, а прежняя нет, считаем карточкой именно её место на странице
      if (text.length > 1 && (!cur.title || (heading && !cur.heading))) { cur.title = text; cur.idx = m.index; cur.end = re.lastIndex; cur.href = href; }
      if (heading) cur.heading = true;
    }
  }
  const list = [...found.values()].sort((a, b) => a.idx - b.idx);
  const hits = [];
  list.forEach((p, i) => {
    if (!p.title) return;
    if (wantType && SECTION_TYPE[p.section] !== wantType) return;
    const prevIdx = i > 0 ? list[i - 1].idx : 0;
    const nextIdx = i + 1 < list.length ? Math.min(...list[i + 1].starts.filter((x) => x > p.idx), list[i + 1].idx) : html.length; // граница — начало следующей карточки (вместе с её картинкой)
    // картинка — ближайшая к ссылке (чаще всего прямо перед ней или сразу после)
    const winStart = Math.max(prevIdx, p.idx - 900);
    const around = html.slice(winStart, Math.min(nextIdx, p.end + 900));
    const imgs = [...around.matchAll(IMG_RE)]
      .map((x) => ({ u: x[1] || x[2], d: Math.abs(winStart + x.index - p.idx) }))
      .filter((x) => !/logo|avatar|icon|emoji|smile|banner|pixel/i.test(x.u))
      .sort((a, b) => a.d - b.d) // берём картинку, ближайшую к ссылке на проект
      .map((x) => x.u);
    // настоящая карточка проекта: либо есть картинка, либо ссылка-заголовок, либо на проект ведёт несколько ссылок
    // (картинка + название + «Читать далее»). Одиночная ссылка без картинки — это пункт меню или виджета.
    if (!loose && !imgs.length && !p.heading && p.count < 2) return;
    const { title, versions } = splitTitle(p.title);
    // описание — первый осмысленный кусок текста после названия
    const after = strip(html.slice(p.end, Math.min(nextIdx, p.end + 2500)));
    const desc = after.replace(/\[[^\]]+\]/g, ' ').split(/Категория:|Скачать|Читать далее|Подробнее/)[0].replace(/(?:\s+\d{1,3})+\s*$/, '').replace(/\s+/g, ' ').trim();
    hits.push({
      source: 'inside',
      id: p.href.replace(/^https?:\/\/(?:www\.)?minecraft-inside\.ru/i, '').replace(/^\/+/, ''),
      title,
      description: (desc.length > 220 ? desc.slice(0, 217).replace(/\s+\S*$/, '') + '…' : desc) || (versions.length ? 'Версии: ' + versions.join(', ') : ''),
      icon: imgs[0] ? absolutize(imgs[0]) : null,
      downloads: null,
      author: versions.length ? versions.slice(0, 4).join(' · ') : 'Minecraft Inside',
      url: absolutize(p.href),
    });
  });
  return hits;
}


// ───────────── Тематики («Тематика: Все · Оружие · Мобы …») ─────────────
// Список категорий берём с самого сайта: со страницы раздела читаем блок «Тематика». Так лаунчер не ломается,
// если сайт добавит или переименует категорию. Для карт, модов, текстур, шейдеров и сборок список свой.
const NOT_CAT_SLUG = /^(?:page|top|new|popular|rating|download|add|search|tags?|rss|print|\d[\d.]*)$/i;
function parseCategories(html, section) {
  const re = new RegExp(`<a\\b[^>]*href=["'](?:https?:\\/\\/(?:www\\.)?minecraft-inside\\.ru)?\\/${section}\\/([a-z0-9_-]+(?:\\/[a-z0-9_-]+)?)\\/?["'][^>]*>([\\s\\S]*?)<\\/a>`, 'gi');
  const grab = (chunk) => {
    const out = new Map();
    for (const m of chunk.matchAll(re)) {
      const slug = m[1].toLowerCase();
      if (slug.split('/').some((p) => NOT_CAT_SLUG.test(p))) continue; // версии игры, страницы, служебные ссылки
      const label = strip(m[2]);
      if (label.length < 2 || label.length > 40 || /^все\b/i.test(label) || /^\d[\d.\s]*$/.test(label)) continue;
      if (!out.has(slug)) out.set(slug, { id: `${section}/${slug}`, label });
    }
    return [...out.values()];
  };
  // сначала ищем рядом с подписью «Тематика:» (или «Категории:»), как на сайте
  for (const lab of html.matchAll(/(?:Тематика|Категории|Категория)\s*:?/gi)) {
    const found = grab(html.slice(lab.index, lab.index + 9000));
    if (found.length >= 3) return found.slice(0, 40);
  }
  return [];
}
const catCache = new Map();
async function categories(type) {
  const section = SECTION[type];
  if (!section) return [];
  if (catCache.has(section)) return catCache.get(section);
  const html = await web.fetchHtml(`${BASE}/${section}/`);
  const cats = parseCategories(html, section);
  if (cats.length) catCache.set(section, cats);
  return cats;
}

async function search(q) {
  const page = q.page || 0;
  const section = SECTION[q.type];
  if (!section) return { ok: false, error: 'Этого раздела нет на Minecraft Inside.' };
  let url;
  const cat = !q.query && typeof q.category === 'string' && q.category.startsWith(section + '/') && /^[a-z]+(?:\/[a-z0-9_-]+){1,2}$/i.test(q.category) ? q.category : null;
  if (cat) {
    url = `${BASE}/${cat}/${page > 0 ? 'page/' + (page + 1) + '/' : ''}`;
  } else if (q.query) {
    url = `${BASE}/index.php?do=search&subaction=search&story=${encodeURIComponent(q.query)}`;
    if (page > 0) url += `&search_start=${page + 1}&result_from=${page * 10 + 1}&full_search=0`;
  } else {
    url = `${BASE}/${section}/${q.mc ? q.mc + '/' : ''}${page > 0 ? 'page/' + (page + 1) + '/' : ''}`;
  }
  let html;
  try { html = await web.fetchHtml(url); } catch (e) {
    if (/HTTP 404/.test(String(e.message))) return { ok: true, total: 0, hits: [] };
    throw e;
  }
  const { hits, maxPage } = parseList(html, q.query || cat ? q.type : null);
  // при поиске и в категории подсказываем версию: оставляем только то, что подходит под выбранную
  const filtered = (q.query || cat) && q.mc ? hits.filter((h) => !h.author || h.author.includes(q.mc) || !/\d\.\d/.test(h.author)) : hits;
  const out = filtered.length ? filtered : hits;
  const total = out.length ? Math.max(maxPage, page + (out.length >= 8 ? 2 : 1)) * PER_PAGE : 0;
  return { ok: true, total, hits: out };
}

// ───────────── Страница проекта: список файлов ─────────────
const verNum = (v) => v.split('.').map((n) => parseInt(n, 10) || 0);
const cmpVer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

function parseFile(label) {
  // «Для 1.21.10 - 1.21.1 neoforge», «Для 1.19.2 fabric quilt», «Для 1.20.1 (47.1.3) forge»
  const m = /Для\s+(\d+(?:\.\d+)+)(?:\s*[-–]\s*(\d+(?:\.\d+)+))?/i.exec(label);
  if (!m) return null;
  const a = m[1], b = m[2] || m[1];
  const lower = label.toLowerCase();
  const loaders = ['neoforge', 'forge', 'fabric', 'quilt'].filter((l) => new RegExp(`(?:^|[^a-z])${l}(?![a-z])`).test(lower));
  return { from: cmpVer(a, b) <= 0 ? a : b, to: cmpVer(a, b) <= 0 ? b : a, loaders, label: label.slice(0, 80) };
}

async function details(id) {
  const html = await web.fetchHtml(absolutize(id));
  const files = [];
  const seen = new Set();
  const add = (fid, text) => {
    if (seen.has(fid)) return;
    const p = parseFile(text);
    if (!p) return;
    seen.add(fid);
    files.push({ id: fid, url: `${BASE}/download/${fid}/`, ...p });
  };
  for (const row of html.match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
    const d = /\/download\/(\d+)\//.exec(row);
    if (d) add(d[1], strip(row));
  }
  if (!files.length) {
    for (const mm of html.matchAll(/\/download\/(\d+)\//g)) {
      const ctx = strip(html.slice(Math.max(0, mm.index - 220), mm.index + 40));
      const lastFor = ctx.lastIndexOf('Для ');
      if (lastFor >= 0) add(mm[1], ctx.slice(lastFor));
    }
  }
  const t = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  return { title: t ? splitTitle(strip(t[1])).title : '', files };
}

// Выбор файла под нужную версию и загрузчик
function pick(files, { mc, loader }) {
  let list = files;
  if (mc) list = list.filter((f) => cmpVer(f.from, mc) <= 0 && cmpVer(mc, f.to) <= 0);
  if (!list.length) return null;
  if (loader) {
    // Quilt запускает и Fabric-моды, поэтому для него Fabric-файл подходит как запасной вариант
    for (const l of loader === 'quilt' ? ['quilt', 'fabric'] : [loader]) {
      const hit = list.find((f) => f.loaders.includes(l));
      if (hit) return hit;
    }
    // мод без явной пометки загрузчика — берём как есть, а вот чужой загрузчик не подсовываем
    const unmarked = list.filter((f) => !f.loaders.length);
    return unmarked[0] || null;
  }
  return list[0];
}

module.exports = { search, details, pick, categories, parseCategories, BASE, SECTION };
