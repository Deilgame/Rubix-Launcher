<!-- RUBIX Launcher 1.2.3 -->
# RUBIX — Minecraft launcher

Electron-лаунчер для Windows: вход через Microsoft, версии Vanilla/Fabric/Forge/NeoForge, моды, шейдеры,
ресурс-паки, датапаки и сборки (Modrinth + CurseForge), смена скина.

## Запуск
```
npm install
npm start
```
Нужен Node.js 18+ (https://nodejs.org).

## Сборка в .exe
```
npm run dist
```
Установщик появится в папке `dist/`.

## Где что лежит
- `main.js` — основной процесс: вход, запуск игры, каталог, скины
- `lib/net.js` — скачивание (потоком, ретраи, 32 потока), прогресс, предзагрузка версии
- `lib/loaders.js` — Fabric, Forge, NeoForge
- `lib/gpu.js` — выбор видеокарты (реестр Windows)
- `src/` — интерфейс (`index.html`, `styles.css`, `renderer.js`)
- `assets/` — логотип, фон, заголовок Minecraft (вырезаны из макета; замени своими файлами с теми же именами)
- Данные игры: `%APPDATA%\.rubix` (версии, моды, сборки в `instances/`)

## Свой Azure client ID
В `main.js` в начале файла есть `AZURE_CLIENT_ID`. Пока `null` — используется встроенный в msmc.

## CurseForge
Ключ вводится в Настройки → Каталог (бесплатно: https://console.curseforge.com/). Без него работает только Modrinth.

## Пока не поддерживается
      Linux/macOS
- У каждой версии и загрузчика своя папка игры (моды, ресурс-паки, шейдеры, миры), кнопка «Папка …» в поиске проектов.
- Исправлен баг поиска: тип каталога меняется сразу, устаревшие ответы отбрасываются.
