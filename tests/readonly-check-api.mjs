/**
 * PHONEStore - Kiem tra API CHI DOC (an toan voi du lieu demo).
 *
 * Chi goi cac endpoint GET ma Frontend su dung + kiem tra phan quyen / an du lieu nhay cam.
 * KHONG tao, sua, xoa du lieu nghiep vu. Dang nhap chi ghi them 1 dong refresh_tokens.
 *
 * Cach chay (Backend dang chay):  node tests/readonly-check-api.mjs [http://localhost:8080/api]
 * Ban online: dat bien moi truong ADMIN_PASSWORD (mat khau admin online) truoc khi chay.
 */
const API = process.argv[2] || 'http://localhost:8080/api';
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`);
};

async function login(email, password) {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  return (await r.json()).accessToken;
}
async function get(path, token) {
  const r = await fetch(API + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  let body = null;
  try { body = await r.json(); } catch { /* khong co body */ }
  return { status: r.status, body };
}

const admin = await login('admin@phonestore.vn', process.env.ADMIN_PASSWORD || 'Admin@123');
const cust = await login('customer@phonestore.vn', 'Customer@123');
check('Dang nhap 2 tai khoan demo', !!admin && !!cust);

const products = await get('/products?size=50');
check('Co it nhat 15 dien thoai', products.body.totalElements >= 15, `(${products.body.totalElements})`);
const p = products.body.content[0];

const endpoints = [
  ['/brands'], ['/categories'], ['/coupons/available'], ['/products?keyword=iphone&sort=price_asc'],
  [`/products/${p.id}`], [`/products/slug/${p.slug}`], [`/products/${p.id}/related?limit=4`], [`/products/${p.id}/reviews`],
  ['/users/me', cust], ['/cart', cust], ['/addresses', cust], ['/orders?page=0&size=10', cust],
  [`/reviews/eligibility?productId=${p.id}`, cust],
  ['/admin/dashboard?year=2026', admin], ['/admin/products?active=true', admin], [`/admin/products/${p.id}`, admin],
  ['/admin/brands', admin], ['/admin/brands/1', admin], ['/admin/categories', admin], ['/admin/categories/1', admin],
  ['/admin/coupons', admin], ['/admin/coupons/1', admin], ['/admin/orders?status=PENDING', admin],
  ['/admin/users?role=CUSTOMER', admin], ['/admin/users/2', admin], ['/admin/users/2/orders', admin],
  ['/admin/reviews', admin],
];
for (const [path, token] of endpoints) {
  const r = await get(path, token);
  check(`GET ${path}`, r.status === 200, `-> ${r.status}`);
}

// Bao mat: phan quyen va khong lo du lieu nhay cam
const me = await get('/users/me', cust);
check('Khong tra password / passwordHash', !JSON.stringify(me.body).toLowerCase().includes('password'));
const myOrders = await get('/orders?size=50', cust);
if (myOrders.body.content.length > 0) {
  const detail = await get(`/orders/${myOrders.body.content[0].id}`, cust);
  check('Khach hang khong nhan duoc ghi chu noi bo (adminNote = null)', detail.body.adminNote == null);
}
const notFound = await get('/products/999999');
check('Loi 404 tra JSON, khong co stack trace', notFound.status === 404 && !JSON.stringify(notFound.body).includes('at com.'));
check('CUSTOMER goi API admin -> 403', (await get('/admin/dashboard', cust)).status === 403);
check('ADMIN goi API gio hang -> 403', (await get('/cart', admin)).status === 403);
check('Khong co token -> 401', (await get('/cart')).status === 401);
check('Token gia mao -> 401', (await get('/users/me', 'abc.def.ghi')).status === 401);

console.log(`\n${results.filter(Boolean).length}/${results.length} PASS`);
process.exit(results.every(Boolean) ? 0 : 1);
