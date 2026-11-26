// Прописывает твой репозиторий в package.json (обновления и ссылки):
//   node scripts/set-repo.js твой_ник/rubix-launcher
const fs = require('fs');
const path = require('path');
const arg = process.argv[2] || '';
const m = arg.match(/^([A-Za-z0-9-_.]+)\/([A-Za-z0-9-_.]+)$/);
if (!m) {
  console.error('Использование: node scripts/set-repo.js владелец/репозиторий\nНапример: node scripts/set-repo.js твой_ник/rubix-launcher');
  process.exit(1);
}
const [, owner, repo] = m;
const file = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
pkg.repository = { type: 'git', url: `git+https://github.com/${owner}/${repo}.git` };
pkg.build.publish = [{ provider: 'github', owner, repo, releaseType: 'release' }];
fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
console.log(`Готово: обновления будут браться из github.com/${owner}/${repo}`);
