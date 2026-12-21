/**
 * PHONEStore - Kiem tra giao dien CHI DOC (an toan voi du lieu demo).
 *
 * Chi dieu huong va doc cac trang khach hang + 12 trang quan tri (lazy-load), kiem tra phan quyen route,
 * F5 giu phien dang nhap va khong co loi JavaScript. KHONG dang ky, dat hang hay sua du lieu.
 * Dang nhap chi ghi them dong refresh_tokens.
 *
 * Cach chay (Backend + Frontend dang chay):  cd tests && npm install && node readonly-check-ui.mjs [http://localhost:5173]
 */
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const executablePath = BROWSERS.find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('Khong tim thay Chrome/Edge');

const BASE = process.argv[2] || 'http://localhost:5173';
const results = [];
const errors = [];
const check = (name, ok, d = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${d}`); };

const browser = await chromium.launch({ executablePath, headless: true });

async function waitReady(page) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.body.innerText.includes('Đang tải'), null, { timeout: 15000 }).catch(() => {});
}

// ---- Khach vang lai
const g = await (await browser.newContext({ viewport: { width: 1366, height: 860 } })).newPage();
g.on('pageerror', (e) => errors.push(`guest: ${e.message}`));
await g.goto(BASE + '/'); await waitReady(g);
check('Trang chu co the san pham', (await g.locator('.product-card, .ps-product-card, [class*=product]').count()) > 3);
await g.goto(BASE + '/products'); await waitReady(g);
check('Danh sach san pham', (await g.locator('body').innerText()).includes('₫') || (await g.locator('body').innerText()).includes('đ'));
await g.goto(BASE + '/products/iphone-15-pro-max-256gb'); await waitReady(g);
check('Chi tiet san pham', (await g.locator('h1').first().innerText()).toLowerCase().includes('iphone'));
await g.goto(BASE + '/khong-ton-tai'); await waitReady(g);
check('Trang 404', (await g.locator('body').innerText()).includes('404'));
await g.goto(BASE + '/admin'); await waitReady(g);
check('Khach vang lai vao /admin -> login', g.url().includes('/login'));

async function login(page, email, pw) {
  await page.goto(BASE + '/login'); await waitReady(page);
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', pw);
  await page.click('form button[type=submit]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  await waitReady(page);
}

// ---- Admin: tat ca trang (lazy-load)
const a = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
a.on('pageerror', (e) => errors.push(`admin: ${e.message}`));
// 401 cua /auth/refresh khi chua co cookie la hanh vi du kien (AuthContext thu khoi phuc phien).
a.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('401')) errors.push(`admin console: ${m.text()}`); });
await login(a, 'admin@phonestore.vn', process.env.ADMIN_PASSWORD || 'Admin@123');
check('Admin dang nhap -> /admin', new URL(a.url()).pathname === '/admin');
check('Dashboard ve bieu do (canvas)', await a.locator('canvas').first().waitFor({ timeout: 15000 }).then(() => true, () => false));
for (const path of ['/admin/products', '/admin/products/new', '/admin/products/1/edit', '/admin/categories', '/admin/brands',
  '/admin/orders', '/admin/users', '/admin/users/2', '/admin/coupons', '/admin/reviews', '/admin/statistics']) {
  await a.goto(BASE + path); await waitReady(a);
  const text = await a.locator('main, .admin-content, body').first().innerText();
  const sidebar = await a.locator('text=Quản lý sản phẩm').count();
  check(`Admin ${path}`, sidebar > 0 && !text.includes('Không tìm thấy trang') && text.length > 100);
}
check('Statistics ve bieu do', await a.locator('canvas').first().waitFor({ timeout: 15000 }).then(() => true, () => false));
await a.goto(BASE + '/admin/orders'); await waitReady(a);
const firstOrder = a.locator('a[href^="/admin/orders/"]').first();
await firstOrder.click(); await waitReady(a);
check('Admin chi tiet don hang', await a.getByText(/Đơn hàng #PS/).first().waitFor({ timeout: 15000 }).then(() => true, () => false));
// Dieu huong noi bo bang sidebar (client-side, tai chunk khi can)
await a.click('a[href="/admin/coupons"]'); await waitReady(a);
check('Dieu huong sidebar -> ma giam gia', await a.getByText('WELCOME10').first().waitFor({ timeout: 15000 }).then(() => true, () => false));

// ---- Customer: chi xem
const c = await (await browser.newContext({ viewport: { width: 1366, height: 860 } })).newPage();
c.on('pageerror', (e) => errors.push(`customer: ${e.message}`));
await login(c, 'customer@phonestore.vn', 'Customer@123');
for (const path of ['/account/profile', '/account/orders', '/account/addresses', '/cart']) {
  await c.goto(BASE + path); await waitReady(c);
  check(`Customer ${path}`, (await c.locator('body').innerText()).length > 100);
}
await c.goto(BASE + '/account/orders'); await waitReady(c);
check('Customer co lich su don', (await c.locator('body').innerText()).includes('PS26'));
await c.reload(); await waitReady(c);
check('F5 van giu dang nhap', new URL(c.url()).pathname === '/account/orders');
await c.goto(BASE + '/admin'); await waitReady(c);
check('Customer vao /admin -> /forbidden', c.url().includes('/forbidden'));

check('Khong co loi JavaScript', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(`\n${BASE}: ${results.filter(Boolean).length}/${results.length} PASS`);
process.exit(results.every(Boolean) ? 0 : 1);
