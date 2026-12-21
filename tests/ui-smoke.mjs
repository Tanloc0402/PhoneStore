/**
 * PHONEStore - Kiem thu giao dien (smoke test) bang trinh duyet that.
 *
 * Yeu cau: Backend chay o :8080, Frontend (npm run dev) chay o :5173, may co Google Chrome hoac Edge.
 *   cd tests && npm install && node ui-smoke.mjs
 *
 * Kiem tra: moi trang hien thi noi dung (khong trang trang), khong loi JavaScript,
 * khong co link noi bo dan toi trang 404, luong mua hang COD qua giao dien,
 * phan quyen (customer khong vao duoc /admin). Chup anh man hinh vao docs/screenshots.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.UI_BASE || 'http://localhost:5173';
const here = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.resolve(here, '../docs/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const executablePath = BROWSERS.find((p) => fs.existsSync(p));

const results = [];
function check(id, name, ok, detail = '') {
  results.push({ id, name, pass: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${!ok && detail ? `  -> ${detail}` : ''}`);
}

const jsErrors = [];
function watch(page, label) {
  page.on('pageerror', (e) => jsErrors.push(`[${label}] ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|ERR_|status of 40[134]/.test(m.text())) jsErrors.push(`[${label}] ${m.text()}`);
  });
}

async function visit(page, url, shot, { waitFor = 'main, .ps-admin-content', full = false } = {}) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForSelector(waitFor, { timeout: 10000 });
  await page.waitForTimeout(400);
  const text = (await page.locator('body').innerText()).trim();
  const is404 = await page.locator('.ps-404').count();
  if (shot && full) {
    await page.addStyleTag({ content: '.ps-header{position:static!important}' });
    // Cuon het trang de anh lazy-load tai xong truoc khi chup toan trang
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
  }
  if (shot) await page.screenshot({ path: path.join(SHOTS, `${shot}.png`), fullPage: full });
  return { textLength: text.length, is404: is404 > 0 };
}

async function login(page, email, password) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', password);
  await page.click('button[type=submit]');
  await page.waitForTimeout(1500);
}

async function collectLinks(page) {
  return page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')));
}

async function main() {
  if (!executablePath) throw new Error('Khong tim thay Chrome/Edge');
  const browser = await chromium.launch({ executablePath, headless: true });
  const allLinks = new Set();

  // ---------------- KHACH (chua dang nhap) ----------------
  const guestCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' });
  const guest = await guestCtx.newPage();
  watch(guest, 'guest');

  let r = await visit(guest, '/', '01-trang-chu', { full: true });
  const cards = await guest.locator('.ps-product-card').count();
  check('UI-01', 'Trang chu hien thi san pham tu API', r.textLength > 200 && cards >= 8, `cards=${cards}`);
  (await collectLinks(guest)).forEach((l) => allLinks.add(l));

  r = await visit(guest, '/products', '02-danh-sach-san-pham', { full: true });
  check('UI-02', 'Trang danh sach san pham', (await guest.locator('.ps-product-card').count()) >= 12);
  (await collectLinks(guest)).forEach((l) => allLinks.add(l));

  await guest.fill('.ps-search input', 'samsung');
  await guest.press('.ps-search input', 'Enter');
  await guest.waitForTimeout(1200);
  const names = await guest.locator('.ps-product-name').allInnerTexts();
  check('UI-03', 'Tim kiem "samsung" tu header', names.length > 0 && names.every((n) => /samsung/i.test(n)), names.join('|'));
  await guest.screenshot({ path: path.join(SHOTS, '03-tim-kiem.png') });

  await visit(guest, '/products?brandId=1&sort=price_desc', '04-loc-sap-xep');
  check('UI-04', 'Loc theo thuong hieu + sap xep', (await guest.locator('.ps-chip').count()) >= 1);

  const firstSlug = (await guest.locator('.ps-product-name').first().getAttribute('href'));
  r = await visit(guest, firstSlug, '05-chi-tiet-san-pham', { full: true });
  check('UI-05', 'Trang chi tiet san pham co thong so ky thuat', (await guest.locator('.ps-spec-table tr').count()) > 3);
  (await collectLinks(guest)).forEach((l) => allLinks.add(l));

  await guest.goto(`${BASE}/cart`, { waitUntil: 'networkidle' });
  check('UI-06', 'Khach chua dang nhap vao /cart bi chuyen toi /login', guest.url().includes('/login'));
  await visit(guest, '/register', '06-dang-ky', { waitFor: 'form' });
  await visit(guest, '/login', '07-dang-nhap', { waitFor: 'form' });
  r = await visit(guest, '/khong-ton-tai', '08-trang-404');
  check('UI-07', 'Trang 404 cho duong dan khong ton tai', r.is404);

  // Dang ky tai khoan moi qua giao dien
  const email = `ui_${Date.now()}@example.com`;
  await guest.goto(`${BASE}/register`, { waitUntil: 'networkidle' });
  const inputs = guest.locator('form input');
  await inputs.nth(0).fill('Khách Hàng UI');
  await inputs.nth(1).fill(email);
  await inputs.nth(2).fill(`09${Date.now().toString().slice(-8)}`);
  await inputs.nth(3).fill('Test1234');
  await inputs.nth(4).fill('Test1234');
  await guest.click('button[type=submit]');
  await guest.waitForTimeout(1500);
  check('UI-08', 'Dang ky qua giao dien -> tu dang nhap', (await guest.locator('.ps-header .ps-header-btn.dropdown-toggle').innerText()).includes('Khách Hàng UI'));
  await guestCtx.close();

  // ---------------- CUSTOMER ----------------
  const custCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' });
  const cust = await custCtx.newPage();
  watch(cust, 'customer');
  await login(cust, 'customer@phonestore.vn', 'Customer@123');
  check('UI-09', 'Dang nhap customer qua giao dien', !cust.url().includes('/login'));

  // F5 van giu dang nhap (refresh token cookie)
  await cust.reload({ waitUntil: 'networkidle' });
  await cust.waitForTimeout(800);
  check('UI-10', 'Tai lai trang van giu phien dang nhap (refresh cookie HttpOnly)', (await cust.locator('.ps-header .ps-header-btn.dropdown-toggle').count()) > 0);

  // Them gio hang tu trang chi tiet
  await cust.goto(`${BASE}/products?sort=price_asc&inStock=true`, { waitUntil: 'networkidle' });
  await cust.locator('.ps-product-name').first().click();
  await cust.waitForSelector('.ps-gallery-main');
  await cust.locator('button.btn-lg', { hasText: 'Thêm vào giỏ' }).click();
  await cust.waitForTimeout(1200);
  const count = await cust.locator('.ps-cart-count').innerText().catch(() => '0');
  check('UI-11', 'Them vao gio hang cap nhat so luong tren header', Number(count) >= 1, count);

  r = await visit(cust, '/cart', '09-gio-hang');
  check('UI-12', 'Trang gio hang hien thi san pham', (await cust.locator('.ps-cart-table tbody tr').count()) >= 1);

  await cust.getByRole('button', { name: 'Tiến hành đặt hàng' }).click();
  await cust.waitForSelector('.ps-summary');
  await cust.waitForTimeout(800);
  await cust.screenshot({ path: path.join(SHOTS, '10-thanh-toan-cod.png'), fullPage: true });
  const hasAddress = await cust.locator('.ps-address-option input[name=address]').count();
  check('UI-13', 'Trang thanh toan co dia chi + tong tien tu Backend', hasAddress > 0 && /₫/.test(await cust.locator('.ps-summary .text-danger.fs-4').innerText()));
  await cust.fill('textarea', 'Giao giờ hành chính (test UI)');
  await cust.getByRole('button', { name: /Xác nhận đặt hàng/ }).click();
  await cust.waitForURL(/order-success/, { timeout: 10000 });
  await cust.waitForTimeout(800);
  await cust.screenshot({ path: path.join(SHOTS, '11-dat-hang-thanh-cong.png') });
  check('UI-14', 'Dat hang COD qua giao dien thanh cong', cust.url().includes('/order-success/'));
  const orderId = cust.url().split('/').pop();

  await visit(cust, '/account/orders', '12-lich-su-don-hang');
  check('UI-15', 'Lich su mua hang co don vua dat', (await cust.locator('.ps-order-card').count()) >= 1);
  await visit(cust, `/account/orders/${orderId}`, '13-chi-tiet-don-hang', { full: true });
  check('UI-16', 'Chi tiet don hang co nut huy (PENDING)', (await cust.getByRole('button', { name: 'Hủy đơn hàng' }).count()) === 1);
  await visit(cust, '/account/profile', '14-thong-tin-ca-nhan');
  await visit(cust, '/account/addresses', '15-so-dia-chi');
  check('UI-17', 'Trang so dia chi', (await cust.locator('.ps-address-card').count()) >= 1);
  (await collectLinks(cust)).forEach((l) => allLinks.add(l));

  await cust.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
  await cust.waitForTimeout(500);
  check('UI-18', 'Customer truy cap /admin bi chuyen sang trang 403', cust.url().includes('/forbidden'));

  // Responsive mobile
  await cust.setViewportSize({ width: 390, height: 844 });
  await visit(cust, '/', '16-mobile-trang-chu');
  const overflow = await cust.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('UI-19', 'Giao dien mobile khong bi tran ngang', overflow <= 2, `overflow=${overflow}px`);
  await custCtx.close();

  // ---------------- ADMIN ----------------
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN' });
  const admin = await adminCtx.newPage();
  watch(admin, 'admin');
  await login(admin, 'admin@phonestore.vn', 'Admin@123');
  check('UI-20', 'Dang nhap admin chuyen vao /admin', admin.url().endsWith('/admin'));

  const adminPages = [
    ['/admin', '20-admin-dashboard', 'canvas'],
    ['/admin/products', '21-admin-san-pham', 'table'],
    ['/admin/products/new', '22-admin-them-san-pham', 'form'],
    ['/admin/categories', '23-admin-danh-muc', 'table'],
    ['/admin/brands', '24-admin-thuong-hieu', 'table'],
    ['/admin/orders', '25-admin-don-hang', 'table'],
    ['/admin/users', '26-admin-khach-hang', 'table'],
    ['/admin/coupons', '27-admin-ma-giam-gia', 'table'],
    ['/admin/reviews', '28-admin-danh-gia', '.ps-card'],
    ['/admin/statistics', '29-admin-thong-ke', 'canvas'],
  ];
  for (const [url, shot, sel] of adminPages) {
    const res = await visit(admin, url, shot, { waitFor: sel });
    check(`UI-A${url.split('/').length}${shot.slice(0, 2)}`, `Trang ${url} hien thi`, res.textLength > 100 && !res.is404);
    (await collectLinks(admin)).forEach((l) => allLinks.add(l));
  }

  // Admin xac nhan don vua dat qua giao dien
  await visit(admin, `/admin/orders/${orderId}`, '30-admin-chi-tiet-don', { waitFor: '.ps-card' });
  await admin.getByRole('button', { name: /Xác nhận đơn/ }).click();
  await admin.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await admin.waitForTimeout(1200);
  check('UI-21', 'Admin xac nhan don hang qua giao dien', (await admin.locator('.badge', { hasText: 'Đã xác nhận' }).count()) >= 1);
  await admin.screenshot({ path: path.join(SHOTS, '31-admin-don-da-xac-nhan.png'), fullPage: true });

  // Kiem tra link chet: moi link noi bo thu thap duoc khong dan toi trang 404
  const dead = [];
  for (const link of allLinks) {
    if (link.startsWith('/admin') ) {
      await admin.goto(BASE + link, { waitUntil: 'networkidle' });
      if (await admin.locator('.ps-404').count()) dead.push(link);
    } else {
      const p = await adminCtx.newPage();
      await p.goto(BASE + link, { waitUntil: 'networkidle' });
      await p.waitForTimeout(200);
      if (await p.locator('.ps-404').count()) dead.push(link);
      await p.close();
    }
  }
  check('UI-22', `Khong co link noi bo chet (${allLinks.size} link)`, dead.length === 0, dead.join(', '));
  check('UI-23', 'Khong co loi JavaScript trong qua trinh duyet', jsErrors.length === 0, jsErrors.slice(0, 5).join(' || '));

  await browser.close();
  const passed = results.filter((x) => x.pass).length;
  console.log(`\nTONG KET UI: ${passed}/${results.length} PASS`);
  fs.writeFileSync(path.join(here, 'ui-smoke-result.json'), JSON.stringify({ runAt: new Date().toISOString(), passed, total: results.length, results, jsErrors }, null, 2));
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(2); });
