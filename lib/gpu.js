// RUBIX Launcher 1.3.1
'use strict';
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const KEY = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences';
const run = (cmd, args, timeout = 8000) =>
  new Promise((resolve) => execFile(cmd, args, { windowsHide: true, timeout }, (err, stdout) => resolve(err ? null : String(stdout))));

// mode: 'auto' | 'integrated' | 'discrete'
// Это тот же механизм, что «Параметры Windows → Графика → Настройка графики для приложений».
async function setGpuPreference(exePaths, mode) {
  if (process.platform !== 'win32') return;
  for (const exe of exePaths) {
    if (!exe || !fs.existsSync(exe)) continue;
    if (mode === 'integrated' || mode === 'discrete') {
      await run('reg', ['add', KEY, '/v', exe, '/t', 'REG_SZ', '/d', `GpuPreference=${mode === 'discrete' ? 2 : 1};`, '/f']);
    } else {
      await run('reg', ['delete', KEY, '/v', exe, '/f']);
    }
  }
}

// java.exe и javaw.exe лежат рядом — выставляем для обоих
const javaPair = (javaw) => [javaw, path.join(path.dirname(javaw), 'java.exe')];

let gpuCache = null;
async function listGpus() {
  if (gpuCache) return gpuCache;
  if (process.platform !== 'win32') return (gpuCache = []);
  const out = await run('powershell', ['-NoProfile', '-NonInteractive', '-Command', 'Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name']);
  gpuCache = out ? out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [];
  return gpuCache;
}

module.exports = { setGpuPreference, javaPair, listGpus };
