/**
 * PHONEStore - Kiem thu ban ONLINE (Render) bang trinh duyet that (Chrome/Edge headless).
 *
 *   node tests/online-check.mjs https://phonestore-frontend-oxlu.onrender.com            (CHI DOC)
 *   node tests/online-check.mjs https://phonestore-frontend-oxlu.onrender.com --write    (+ luong mua hang)
 *
 * Che do mac dinh KHONG ghi du lieu nghiep vu (dang nhap customer demo chi them 1 dong refresh_tokens).
 * --write: tao 1 tai khoan thu nghiem "QA Online Test" (email qa_online_<thoi gian>@example.com), 1 dia chi,
 *          1 don COD 1 san pham, sau do HUY don ngay -> ton kho duoc hoan lai. Khong dung tai khoan demo.
 * ADMIN_PASSWORD (tuy chon, bien moi truong): kiem tra them dang nhap admin online. Khong bao gio in ra.
 */
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = (process.argv[2] || 'https://phonestore-frontend-oxlu.onrender.com').replace(/\/$/, '');
const WRITE = process.argv.includes('--write');
const ORIGIN = new URL(BASE).origin;
const executablePath = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((p) => fs.existsSync(p));
if (!executablePath) throw new Error('Khong tim thay Chrome/Edge');

const results = [];
const check = (name, ok, d = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${d ? ' — ' + d : ''}`); };
const jsErrors = [];
const badRequests = [];
const apiFailures = [];

async function api(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await r.json(); } catch { /* khong co body */ }
  return { status: r.status, body: json };
}

function watch(page, label) {
  page.on('pageerror', (e) => jsErrors.push(`${label}: ${e.message}`));
  page.on('request', (req) => {
    const u = new URL(req.url());
    // Moi request API / uploads phai di qua CUNG ten mien Frontend (rewrite), khong goi localhost hay domain Backend.
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || (u.hostname.endsWith('onrender.com') && u.origin !== ORIGIN)) {
      badRequests.push(req.url());
    }
  });
  page.on('response', (res) => {
    const u = new URL(res.url());
    if (u.origin === ORIGIN && u.pathname.startsWith('/api/') && res.status() >= 400
        && !(u.pathname === '/api/auth/refresh' && res.status() === 401)) {
      apiFailures.push(`${label}: ${res.status()} ${u.pathname}`);
    }
  });
}

async function ready(page) {
  await page.waitForLoadState('networkidle', { timeout: 120000 }).catch(() => {});
  await page.waitForFunction(() => !document.body.innerText.includes('Đang tải'), null, { timeout: 30000 }).catch(() => {});
}

const browser = await chromium.launch({ executablePath, headless: true });

// ================= 0. Backend qua rewrite cung ten mien =================
const health = await api('GET', '/health');
check('Backend health qua rewrite /api', health.status === 200 && health.body?.status === 'UP' && health.body?.database === 'UP', JSON.stringify(health.body));

// ================= 1. Khach vang lai (chi doc) =================
const gCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' });
const g = await gCtx.newPage();
watch(g, 'guest');

const catalogStatus = {};
g.on('response', (res) => {
  const p = new URL(res.url()).pathname;
  if (p === '/api/brands' || p === '/api/categories') catalogStatus[p] = res.status();
});
await g.goto(BASE + '/', { timeout: 120000 }); await ready(g);
check('Trang chu hien thi san pham', (await g.locator('.ps-product-name').count()) > 3);
check('Thuong hieu va danh muc tai qua /api (200)', catalogStatus['/api/brands'] === 200 && catalogStatus['/api/categories'] === 200, JSON.stringify(catalogStatus));

await g.goto(BASE + '/products'); await ready(g);
const listText = await g.locator('body').innerText();
check('Danh sach san pham co gia', (await g.locator('.ps-product-name').count()) > 3 && /₫/.test(listText));
check('Khong con thong bao loi ket noi', !listText.includes('Không thể kết nối tới máy chủ'));

const imgs = await g.locator('img').evaluateAll((els) => els.filter((e) => !e.src.includes('no-image'))
  .map((e) => ({ src: e.src, ok: e.complete && e.naturalWidth > 0 })));
check('Anh san pham tai duoc', imgs.length > 3 && imgs.filter((i) => i.ok).length >= imgs.length * 0.9,
  `${imgs.filter((i) => i.ok).length}/${imgs.length} anh`);

const firstHref = await g.locator('a[href^="/products/"]').first().getAttribute('href');
await g.goto(BASE + firstHref); await ready(g);   // mo truc tiep URL chi tiet (nhu F5 / dan link)
check('Chi tiet san pham (mo truc tiep URL)', (await g.locator('h1').first().innerText()).length > 3, firstHref);

await g.reload(); await ready(g);
check('F5 tai trang chi tiet khong loi 404', (await g.locator('h1').first().innerText()).length > 3);

await g.goto(BASE + '/khong-ton-tai'); await ready(g);
check('Duong dan sai -> trang 404 cua React', (await g.locator('body').innerText()).includes('404'));
await g.goto(BASE + '/admin'); await ready(g);
check('Khach vang lai vao /admin -> /login', g.url().includes('/login'));
await g.goto(BASE + '/cart'); await ready(g);
check('Khach vang lai vao /cart -> /login', g.url().includes('/login'));
await gCtx.close();

// ================= 2. Bao mat tai khoan =================
const demoAdmin = await api('POST', '/auth/login', { body: { email: 'admin@phonestore.vn', password: 'Admin@123' } });
check('Mat khau admin demo Admin@123 bi tu choi tren ban online', demoAdmin.status === 401, `HTTP ${demoAdmin.status}`);
const noToken = await api('GET', '/admin/dashboard');
check('API admin khong co token -> 401', noToken.status === 401, `HTTP ${noToken.status}`);

async function loginUi(page, email, password) {
  await page.goto(BASE + '/login'); await ready(page);
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', password);
  await page.click('form button[type=submit]');
  await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 60000 });
  await ready(page);
}

async function checkSession(ctx, page, label) {
  const cookie = (await ctx.cookies(ORIGIN + '/api/auth/refresh')).find((c) => c.name === 'ps_refresh');
  check(`${label}: cookie ps_refresh cung ten mien, HttpOnly, Secure, SameSite=Strict`,
    !!cookie && cookie.httpOnly && cookie.secure && cookie.sameSite === 'Strict' && cookie.domain.replace(/^\./, '') === new URL(BASE).hostname && cookie.path === '/api/auth',
    cookie ? `domain=${cookie.domain} path=${cookie.path}` : 'khong co cookie');
  await page.reload(); await ready(page);
  check(`${label}: F5 van giu dang nhap`, (await page.locator('.ps-header .ps-header-btn.dropdown-toggle').count()) > 0);
}

// ================= 3. Customer demo (chi doc) =================
const cCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' });
const c = await cCtx.newPage();
watch(c, 'customer');
await loginUi(c, 'customer@phonestore.vn', 'Customer@123');
check('Dang nhap customer demo qua giao dien', !c.url().includes('/login'));
await checkSession(cCtx, c, 'Customer demo');
await c.goto(BASE + '/cart'); await ready(c);
check('Customer xem duoc trang gio hang', c.url().includes('/cart'));
await c.goto(BASE + '/admin'); await ready(c);
check('Customer vao /admin -> /forbidden', c.url().includes('/forbidden'));
const custLogin = await api('POST', '/auth/login', { body: { email: 'customer@phonestore.vn', password: 'Customer@123' } });
const custAdmin = await api('GET', '/admin/dashboard', { token: custLogin.body?.accessToken });
check('API admin voi token CUSTOMER -> 403', custAdmin.status === 403, `HTTP ${custAdmin.status}`);
await cCtx.close();

// ================= 4. Admin online (neu co ADMIN_PASSWORD) =================
if (process.env.ADMIN_PASSWORD) {
  const aCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN' });
  const a = await aCtx.newPage();
  watch(a, 'admin');
  await loginUi(a, 'admin@phonestore.vn', process.env.ADMIN_PASSWORD);
  check('Admin dang nhap -> /admin', new URL(a.url()).pathname === '/admin');
  check('Dashboard admin ve bieu do', await a.locator('canvas').first().waitFor({ timeout: 30000 }).then(() => true, () => false));
  await checkSession(aCtx, a, 'Admin');
  await aCtx.close();
} else {
  console.log('SKIP  Dang nhap admin online (khong co bien ADMIN_PASSWORD)');
}

// ================= 5. Luong mua hang (chi khi --write) =================
if (WRITE) {
  const stamp = Date.now();
  const email = `qa_online_${stamp}@example.com`;
  const password = `Qa-${stamp}`;
  const nCtx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' });
  const n = await nCtx.newPage();
  watch(n, 'qa');

  await n.goto(BASE + '/register'); await ready(n);
  const inputs = n.locator('form input');
  await inputs.nth(0).fill('QA Online Test');
  await inputs.nth(1).fill(email);
  await inputs.nth(2).fill(`09${String(stamp).slice(-8)}`);
  await inputs.nth(3).fill(password);
  await inputs.nth(4).fill(password);
  await n.click('form button[type=submit]');
  await n.waitForFunction(() => document.querySelector('.ps-header .ps-header-btn.dropdown-toggle')?.innerText.includes('QA Online'), null, { timeout: 60000 }).catch(() => {});
  check('Dang ky tai khoan moi qua giao dien -> tu dang nhap', (await n.locator('.ps-header .ps-header-btn.dropdown-toggle').innerText().catch(() => '')).includes('QA Online'), email);
  await checkSession(nCtx, n, 'Tai khoan moi');

  const tk = (await api('POST', '/auth/login', { body: { email, password } })).body?.accessToken;
  const addr = await api('POST', '/addresses', { token: tk, body: { recipientName: 'QA Online Test', phone: '0912345678', province: 'Hà Nội', district: 'Cầu Giấy', ward: 'Dịch Vọng', streetAddress: 'Địa chỉ kiểm thử online', isDefault: true } });
  check('Them dia chi giao hang', addr.status === 201 || addr.status === 200, `HTTP ${addr.status}`);

  await n.goto(BASE + '/products?sort=price_asc&inStock=true'); await ready(n);
  await n.locator('.ps-product-name').first().click();
  await n.waitForSelector('.ps-gallery-main', { timeout: 60000 });
  const productId = Number((await n.evaluate(() => location.pathname)).split('/').pop()) || null;
  const slug = (await n.evaluate(() => location.pathname)).split('/').pop();
  const before = (await api('GET', productId ? `/products/${productId}` : `/products/slug/${slug}`)).body;
  await n.locator('button.btn-lg', { hasText: 'Thêm vào giỏ' }).click();
  await n.waitForTimeout(2000);
  const count = await n.locator('.ps-cart-count').innerText().catch(() => '0');
  check('Them vao gio hang (so luong tren header)', Number(count) >= 1, `${before?.name} x${count}`);

  await n.goto(BASE + '/cart'); await ready(n);
  check('Gio hang hien thi san pham', (await n.locator('.ps-cart-table tbody tr').count()) >= 1);
  await n.reload(); await ready(n);
  check('F5 trang gio hang van con san pham', (await n.locator('.ps-cart-table tbody tr').count()) >= 1);

  await n.getByRole('button', { name: 'Tiến hành đặt hàng' }).click();
  await n.waitForSelector('.ps-summary', { timeout: 60000 }); await ready(n);
  await n.fill('textarea', 'ĐƠN KIỂM THỬ ONLINE - sẽ được hủy ngay');
  await n.getByRole('button', { name: /Xác nhận đặt hàng/ }).click();
  await n.waitForURL(/order-success/, { timeout: 90000 }).catch(() => {});
  const orderId = n.url().includes('/order-success/') ? n.url().split('/').pop() : null;
  check('Dat hang COD qua giao dien', !!orderId, orderId ? `order id ${orderId}` : n.url());

  if (orderId) {
    const order = await api('GET', `/orders/${orderId}`, { token: tk });
    const afterOrder = (await api('GET', `/products/${before.id}`)).body;
    check('Don luu tren TiDB: PENDING, COD, UNPAID', order.body?.orderStatus === 'PENDING' && order.body?.paymentMethod === 'COD' && order.body?.payment?.status === 'UNPAID', order.body?.orderCode);
    check('Ton kho giam dung so luong', afterOrder.stockQuantity === before.stockQuantity - 1, `${before.stockQuantity} -> ${afterOrder.stockQuantity}`);
    const cancel = await api('PATCH', `/orders/${orderId}/cancel`, { token: tk, body: { reason: 'Đơn kiểm thử online' } });
    const afterCancel = (await api('GET', `/products/${before.id}`)).body;
    check('Huy don kiem thu -> CANCELLED', cancel.status === 200 && cancel.body?.orderStatus === 'CANCELLED');
    check('Ton kho duoc hoan lai nhu ban dau', afterCancel.stockQuantity === before.stockQuantity, `${afterCancel.stockQuantity}`);
    const cartAfter = await api('GET', '/cart', { token: tk });
    check('Gio hang trong sau khi dat', (cartAfter.body?.items || []).length === 0);
  }
  await nCtx.close();
} else {
  console.log('SKIP  Luong dang ky / gio hang / dat hang (chay them --write de kiem tra)');
}

await browser.close();
check('Moi request API/uploads di qua cung ten mien (khong localhost, khong goi thang Backend)', badRequests.length === 0, badRequests.slice(0, 3).join(' | '));
check('Khong co request /api loi ngoai du kien', apiFailures.length === 0, apiFailures.slice(0, 5).join(' | '));
check('Khong co loi JavaScript', jsErrors.length === 0, jsErrors.slice(0, 3).join(' | '));
const pass = results.filter(Boolean).length;
console.log(`\nTONG KET: ${pass}/${results.length} PASS`);
process.exit(pass === results.length ? 0 : 1);
