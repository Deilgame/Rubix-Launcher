// RUBIX Launcher 1.3.2
// Прописывает репозиторий в package.json и main.js (обновления и ссылки):
//   node scripts/set-repo.js владелец/репозиторий
const fs = require('fs');
const path = require('path');
const arg = process.argv[2] || '';
const m = arg.match(/^([A-Za-z0-9-_.]+)\/([A-Za-z0-9-_.]+)$/);
if (!m) {
  console.error('Использование: node scripts/set-repo.js владелец/репозиторий\nНапример: node scripts/set-repo.js Deilgame/Rubix-Launcher');
  process.exit(1);
}
const [, owner, repo] = m;
const root = path.join(__dirname, '..');
const file = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
pkg.repository = { type: 'git', url: `git+https://github.com/${owner}/${repo}.git` };
pkg.build.publish = [{ provider: 'github', owner, repo, releaseType: 'release' }];
fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
const mainFile = path.join(root, 'main.js');
const src = fs.readFileSync(mainFile, 'utf8');
fs.writeFileSync(mainFile, src.replace(/(const GH = \{ provider: 'github', owner: ')[^']*(', repo: ')[^']*(')/, `$1${owner}$2${repo}$3`));
console.log(`Готово: обновления будут браться из github.com/${owner}/${repo}`);
