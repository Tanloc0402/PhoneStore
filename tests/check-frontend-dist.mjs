/**
 * PHONEStore - Kiem tra ban build Frontend dung cho production (Render Static Site).
 * Ban build KHONG duoc goi API qua localhost / 127.0.0.1 va phai dung duong dan tuong doi "/api".
 *
 * Cach chay (sau khi build KHONG co file .env, giong tren Render):
 *   node tests/check-frontend-dist.mjs frontend/dist
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'frontend/dist';
const assets = join(dist, 'assets');
const jsFiles = readdirSync(assets).filter((f) => f.endsWith('.js'));
const code = jsFiles.map((f) => readFileSync(join(assets, f), 'utf8')).join('\n');
const html = readFileSync(join(dist, 'index.html'), 'utf8');

const checks = [
  ['Co file JS trong dist/assets', jsFiles.length > 0],
  ['Khong goi API qua localhost:<cong> (vd localhost:8080)', !/localhost:\d+/.test(code)],
  ['Khong goi API qua 127.0.0.1', !/127\.0\.0\.1/.test(code)],
  ['Khong goi thang domain onrender.com (phai qua rewrite cung ten mien)', !/onrender\.com/.test(code)],
  ['API base la "/api" tuong doi', /[`'"]\/api[`'"]/.test(code)],
  ['Khong lo bien bi mat (DB_PASSWORD, ADMIN_PASSWORD, JWT_SECRET)', !/DB_PASSWORD|ADMIN_PASSWORD|JWT_SECRET/.test(code + html)],
];

let fail = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) fail++;
}
console.log(`\n${checks.length - fail}/${checks.length} PASS`);
process.exit(fail ? 1 : 0);
