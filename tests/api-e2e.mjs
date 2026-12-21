/**
 * PHONEStore - Kiem thu API end-to-end (chay voi Backend + MySQL that).
 *
 * Cach chay (Backend phai dang chay o cong 8080):
 *   node tests/api-e2e.mjs
 *   node tests/api-e2e.mjs http://localhost:8080/api
 *
 * Script tao du lieu test rieng (tai khoan test_*, san pham TEST-*) va don dep
 * san pham / thuong hieu / danh muc test sau khi chay. Don hang test duoc giu lai
 * (lich su don hang khong duoc xoa).
 */
const API = process.argv[2] || 'http://localhost:8080/api';
const ADMIN = { email: 'admin@phonestore.vn', password: 'Admin@123' };
const CUSTOMER = { email: 'customer@phonestore.vn', password: 'Customer@123' };

const results = [];
let currentGroup = '';

function group(name) {
  currentGroup = name;
  console.log(`\n=== ${name}`);
}

function check(id, name, condition, detail = '') {
  results.push({ id, group: currentGroup, name, pass: !!condition, detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${id}  ${name}${!condition && detail ? `  -> ${detail}` : ''}`);
}

/** Goi API, tra ve { status, body, cookie } */
async function call(method, path, { token, body, cookie } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(API + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  const setCookie = res.headers.get('set-cookie');
  const refresh = setCookie?.match(/ps_refresh=([^;]*)/)?.[1];
  return { status: res.status, body: json, cookie: refresh ? `ps_refresh=${refresh}` : null, setCookie };
}

async function login(cred) {
  const r = await call('POST', '/auth/login', { body: cred });
  if (r.status !== 200) throw new Error(`Login failed for ${cred.email}: ${r.status} ${JSON.stringify(r.body)}`);
  return { token: r.body.accessToken, cookie: r.cookie, user: r.body.user };
}

async function registerUser(tag) {
  const ts = Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
  const body = { fullName: `Test ${tag}`, email: `test_${tag}_${ts}@example.com`, phone: `09${ts.slice(-8)}`, password: 'Test1234' };
  const r = await call('POST', '/auth/register', { body });
  return { ...r, cred: { email: body.email, password: body.password } };
}

async function getStock(productId) {
  const r = await call('GET', `/products/${productId}`);
  return r.body.stockQuantity;
}

async function addAddress(token) {
  const r = await call('POST', '/addresses', {
    token,
    body: { recipientName: 'Người Nhận Test', phone: '0912345678', province: 'Hà Nội', district: 'Cầu Giấy', ward: 'Dịch Vọng', streetAddress: '1 Xuân Thủy', isDefault: true },
  });
  return r.body.id;
}

async function main() {
  console.log(`API: ${API}`);
  const admin = await login(ADMIN);

  // ------------------------------------------------------------------
  group('1. Xac thuc & phan quyen');
  const reg = await registerUser('a');
  check('AUTH-01', 'Dang ky khach hang moi tra 201', reg.status === 201, JSON.stringify(reg.body));
  check('AUTH-02', 'Tai khoan dang ky co role CUSTOMER', reg.body?.user?.role === 'CUSTOMER');
  check('AUTH-03', 'Response khong chua password/passwordHash', !JSON.stringify(reg.body).toLowerCase().includes('password'));
  check('AUTH-04', 'Refresh token dat trong cookie HttpOnly', /HttpOnly/i.test(reg.setCookie || '') && /SameSite=Strict/i.test(reg.setCookie || ''));

  const regAdmin = await call('POST', '/auth/register', {
    body: { fullName: 'Hacker', email: `hacker_${Date.now()}@example.com`, phone: `08${Date.now().toString().slice(-8)}`, password: 'Hack1234', role: 'ADMIN', roleId: 1 },
  });
  check('AUTH-05', 'Gui role=ADMIN khi dang ky van chi tao CUSTOMER', regAdmin.status === 201 && regAdmin.body.user.role === 'CUSTOMER');

  const dup = await call('POST', '/auth/register', { body: { fullName: 'Dup', email: reg.cred.email, phone: '0999999991', password: 'Test1234' } });
  check('AUTH-06', 'Dang ky trung email tra 409', dup.status === 409);

  const weak = await call('POST', '/auth/register', { body: { fullName: 'Weak', email: 'weak@example.com', phone: '0999999992', password: '123' } });
  check('AUTH-07', 'Mat khau yeu bi tu choi (400 + fieldErrors)', weak.status === 400 && weak.body?.fieldErrors?.password);

  const badLogin = await call('POST', '/auth/login', { body: { email: CUSTOMER.email, password: 'sai-mat-khau' } });
  check('AUTH-08', 'Dang nhap sai mat khau tra 401', badLogin.status === 401);

  const cust = await login(CUSTOMER);
  check('AUTH-09', 'Dang nhap tai khoan demo customer thanh cong', !!cust.token && cust.user.role === 'CUSTOMER');
  check('AUTH-10', 'Dang nhap tai khoan demo admin thanh cong', admin.user.role === 'ADMIN');

  const me = await call('GET', '/users/me', { token: cust.token });
  check('AUTH-11', 'GET /users/me voi JWT hop le tra thong tin', me.status === 200 && me.body.email === CUSTOMER.email);
  const noTok = await call('GET', '/users/me');
  check('AUTH-12', 'Goi API can dang nhap khi khong co token tra 401', noTok.status === 401);
  const badTok = await call('GET', '/users/me', { token: 'abc.def.ghi' });
  check('AUTH-13', 'Token gia mao tra 401 TOKEN_INVALID', badTok.status === 401 && badTok.body.code === 'TOKEN_INVALID');

  const custAdminApi = await call('GET', '/admin/dashboard', { token: cust.token });
  check('AUTH-14', 'Customer goi API admin bi 403', custAdminApi.status === 403);
  const custCreateProduct = await call('POST', '/admin/products', { token: cust.token, body: {} });
  check('AUTH-15', 'Customer tao san pham qua API admin bi 403', custCreateProduct.status === 403);
  const adminCart = await call('GET', '/cart', { token: admin.token });
  check('AUTH-16', 'Admin khong dung duoc gio hang (chi CUSTOMER) - 403', adminCart.status === 403);

  // Refresh token rotation
  const newUser = await login(reg.cred);
  const ref1 = await call('POST', '/auth/refresh', { cookie: newUser.cookie });
  check('AUTH-17', 'Refresh token cap access token moi', ref1.status === 200 && !!ref1.body.accessToken);
  const ref2 = await call('POST', '/auth/refresh', { cookie: newUser.cookie });
  check('AUTH-18', 'Refresh token cu bi thu hoi sau khi xoay vong (401)', ref2.status === 401);

  // Doi mat khau
  const cp = await call('PUT', '/users/me/password', { token: ref1.body.accessToken, body: { currentPassword: 'Test1234', newPassword: 'NewPass123' } });
  check('AUTH-19', 'Doi mat khau thanh cong', cp.status === 200);
  const cpLogin = await call('POST', '/auth/login', { body: { email: reg.cred.email, password: 'NewPass123' } });
  check('AUTH-20', 'Dang nhap bang mat khau moi', cpLogin.status === 200);

  // ------------------------------------------------------------------
  group('2. San pham (khach hang)');
  const list = await call('GET', '/products?size=50');
  check('PROD-01', 'Danh sach san pham co >= 15 dien thoai', list.status === 200 && list.body.totalElements >= 15, `total=${list.body.totalElements}`);
  const byBrand = await call('GET', '/products?brandId=2&size=50');
  check('PROD-02', 'Loc theo thuong hieu Samsung chi tra Samsung', byBrand.body.content.length > 0 && byBrand.body.content.every((p) => p.brandName === 'Samsung'));
  const byCat = await call('GET', '/products?categoryId=2&size=50');
  check('PROD-03', 'Loc theo danh muc cao cap', byCat.body.content.length > 0 && byCat.body.content.every((p) => p.categoryId === 2));
  const range = await call('GET', '/products?minPrice=5000000&maxPrice=10000000&size=50');
  check('PROD-04', 'Loc khoang gia 5-10 trieu', range.body.content.length > 0 && range.body.content.every((p) => p.finalPrice >= 5000000 && p.finalPrice <= 10000000));
  const asc = await call('GET', '/products?sort=price_asc&size=50');
  const ascPrices = asc.body.content.map((p) => p.finalPrice);
  check('PROD-05', 'Sap xep gia tang dan', ascPrices.every((v, i) => i === 0 || ascPrices[i - 1] <= v));
  const desc = await call('GET', '/products?sort=price_desc&size=50');
  const descPrices = desc.body.content.map((p) => p.finalPrice);
  check('PROD-06', 'Sap xep gia giam dan', descPrices.every((v, i) => i === 0 || descPrices[i - 1] >= v));
  const search = await call('GET', '/products?keyword=iphone');
  check('PROD-07', 'Tim kiem "iphone"', search.body.content.length > 0 && search.body.content.every((p) => /iphone/i.test(p.name)));
  const page2 = await call('GET', '/products?size=5&page=1');
  check('PROD-08', 'Phan trang (page=1,size=5)', page2.body.page === 1 && page2.body.content.length === 5);
  const featured = await call('GET', '/products?featured=true');
  check('PROD-09', 'San pham noi bat', featured.body.content.length > 0 && featured.body.content.every((p) => p.featured));
  const detail = await call('GET', `/products/slug/${list.body.content[0].slug}`);
  check('PROD-10', 'Chi tiet san pham co thong so ky thuat', detail.status === 200 && detail.body.specifications.length > 0);
  const nf = await call('GET', '/products/slug/khong-ton-tai-xyz');
  check('PROD-11', 'San pham khong ton tai tra 404', nf.status === 404);

  // ------------------------------------------------------------------
  group('3. Admin CRUD (thuong hieu, danh muc, san pham)');
  const brand = await call('POST', '/admin/brands', { token: admin.token, body: { name: `Test Brand ${Date.now()}`, description: 'Brand test' } });
  check('ADM-01', 'Admin them thuong hieu', brand.status === 201 && brand.body.slug);
  const brandUpd = await call('PUT', `/admin/brands/${brand.body.id}`, { token: admin.token, body: { name: `${brand.body.name} Updated`, description: 'x', active: true } });
  check('ADM-02', 'Admin sua thuong hieu', brandUpd.status === 200 && brandUpd.body.name.endsWith('Updated'));
  const cat = await call('POST', '/admin/categories', { token: admin.token, body: { name: `Test Cat ${Date.now()}` } });
  check('ADM-03', 'Admin them danh muc', cat.status === 201);

  const sku = `TEST-${Date.now()}`;
  const productBody = {
    brandId: brand.body.id, categoryId: cat.body.id, name: `Điện thoại Test ${sku}`, sku, price: 5000000, salePrice: 4500000, stockQuantity: 3,
    shortDescription: 'test', description: 'test', featured: false, active: true,
    imageUrls: ['https://example.com/a.jpg'], specifications: [{ name: 'RAM', value: '8GB' }, { name: 'Pin', value: '5000mAh' }],
  };
  const prod = await call('POST', '/admin/products', { token: admin.token, body: productBody });
  check('ADM-04', 'Admin them san pham (co anh + thong so)', prod.status === 201 && prod.body.specifications.length === 2 && prod.body.images.length === 1);
  const badSale = await call('POST', '/admin/products', { token: admin.token, body: { ...productBody, sku: `${sku}-B`, name: `Sale test ${sku}`, salePrice: 9000000 } });
  check('ADM-05', 'Gia khuyen mai > gia goc bi tu choi', badSale.status === 400);
  const dupSku = await call('POST', '/admin/products', { token: admin.token, body: productBody });
  check('ADM-06', 'Trung SKU bi tu choi 409', dupSku.status === 409);
  const prodUpd = await call('PUT', `/admin/products/${prod.body.id}`, { token: admin.token, body: { ...productBody, price: 5200000, specifications: [{ name: 'RAM', value: '12GB' }] } });
  check('ADM-07', 'Admin sua san pham (gia, thong so)', prodUpd.status === 200 && Number(prodUpd.body.price) === 5200000 && prodUpd.body.specifications[0].value === '12GB');
  const stock = await call('PATCH', `/admin/products/${prod.body.id}/stock`, { token: admin.token, body: { stockQuantity: 10 } });
  check('ADM-08', 'Admin cap nhat ton kho', stock.status === 200 && stock.body.stockQuantity === 10);
  const feat = await call('PATCH', `/admin/products/${prod.body.id}/featured`, { token: admin.token, body: { value: true } });
  check('ADM-09', 'Admin danh dau noi bat', feat.body.featured === true);
  const inact = await call('PATCH', `/admin/products/${prod.body.id}/active`, { token: admin.token, body: { value: false } });
  const hidden = await call('GET', `/products/${prod.body.id}`);
  check('ADM-10', 'San pham ngung kinh doanh bi an khoi trang khach (404)', inact.body.active === false && hidden.status === 404);
  await call('PATCH', `/admin/products/${prod.body.id}/active`, { token: admin.token, body: { value: true } });
  const brandDelBlocked = await call('DELETE', `/admin/brands/${brand.body.id}`, { token: admin.token });
  check('ADM-11', 'Khong xoa duoc thuong hieu dang co san pham (409)', brandDelBlocked.status === 409);
  const adminSearch = await call('GET', `/admin/products?keyword=${sku}`, { token: admin.token });
  check('ADM-12', 'Admin tim kiem san pham theo SKU', adminSearch.body.totalElements === 1);

  // ------------------------------------------------------------------
  group('4. Gio hang, dat hang COD, ton kho');
  const buyer = await login({ email: reg.cred.email, password: 'NewPass123' });
  const addrId = await addAddress(buyer.token);
  check('ORD-01', 'Khach hang them dia chi giao hang', !!addrId);

  const pid = prod.body.id;
  const stockBefore = await getStock(pid);
  const add = await call('POST', '/cart/items', { token: buyer.token, body: { productId: pid, quantity: 2 } });
  check('ORD-02', 'Them san pham vao gio hang', add.status === 200 && add.body.totalQuantity === 2);
  const over = await call('POST', '/cart/items', { token: buyer.token, body: { productId: pid, quantity: 50 } });
  check('ORD-03', 'Them vuot ton kho vao gio bi tu choi (400)', over.status === 400);
  const itemId = add.body.items[0].id;
  const upd = await call('PUT', `/cart/items/${itemId}`, { token: buyer.token, body: { quantity: 3 } });
  check('ORD-04', 'Cap nhat so luong trong gio', upd.body.items[0].quantity === 3 && Number(upd.body.subtotal) === 4500000 * 3);

  const pv = await call('POST', '/orders/preview', { token: buyer.token, body: { couponCode: 'WELCOME10' } });
  check('ORD-05', 'Preview: WELCOME10 giam 10% (13.500.000 -> giam 500.000 do tran toi da)', pv.body.couponApplied && Number(pv.body.discountAmount) === 500000, JSON.stringify(pv.body?.discountAmount));
  const pvExp = await call('POST', '/orders/preview', { token: buyer.token, body: { couponCode: 'HETHAN2023' } });
  check('ORD-06', 'Preview: ma het han khong duoc ap dung', pvExp.body.couponApplied === false && /hết hạn/i.test(pvExp.body.couponMessage));

  // Frontend gui kem tong tien gia -> Backend bo qua
  const order = await call('POST', '/orders', {
    token: buyer.token,
    body: { addressId: addrId, couponCode: 'WELCOME10', customerNote: 'Giao giờ hành chính', totalAmount: 1000, subtotal: 1000, discountAmount: 99999999 },
  });
  check('ORD-07', 'Dat hang COD thanh cong (201)', order.status === 201, JSON.stringify(order.body));
  const expectedTotal = 13500000 - 500000; // >= 2tr nen mien phi ship
  check('ORD-08', 'Tong tien do Backend tinh (bo qua totalAmount tu client)', Number(order.body.totalAmount) === expectedTotal, `total=${order.body.totalAmount}`);
  check('ORD-09', 'Don hang PENDING, thanh toan COD/UNPAID, co ban ghi payment', order.body.orderStatus === 'PENDING' && order.body.paymentMethod === 'COD' && order.body.payment?.status === 'UNPAID');
  const stockAfter = await getStock(pid);
  check('ORD-10', 'Ton kho giam dung so luong dat (3)', stockAfter === stockBefore - 3, `${stockBefore} -> ${stockAfter}`);
  const cartAfter = await call('GET', '/cart', { token: buyer.token });
  check('ORD-11', 'San pham da dat bi xoa khoi gio', cartAfter.body.items.length === 0);

  const emptyOrder = await call('POST', '/orders', { token: buyer.token, body: { addressId: addrId } });
  check('ORD-12', 'Dat hang khi gio trong bi tu choi', emptyOrder.status === 400);

  const myOrders = await call('GET', '/orders', { token: buyer.token });
  check('ORD-13', 'Khach xem lich su don hang cua minh', myOrders.body.content.some((o) => o.id === order.body.id));
  const otherView = await call('GET', `/orders/${order.body.id}`, { token: cust.token });
  check('ORD-14', 'Khach khac KHONG xem duoc don cua nguoi khac (404)', otherView.status === 404);
  const otherCancel = await call('PATCH', `/orders/${order.body.id}/cancel`, { token: cust.token, body: {} });
  check('ORD-15', 'Khach khac KHONG huy duoc don cua nguoi khac (404)', otherCancel.status === 404);
  const otherAddr = await call('PUT', `/addresses/${addrId}`, { token: cust.token, body: { recipientName: 'x', phone: '0911111111', province: 'a', district: 'b', ward: 'c', streetAddress: 'd' } });
  check('ORD-16', 'Khach khac KHONG sua duoc dia chi cua nguoi khac (404)', otherAddr.status === 404);

  // Huy don -> hoan kho dung 1 lan
  const couponBefore = (await call('GET', '/admin/coupons?keyword=WELCOME10', { token: admin.token })).body.content[0].usedCount;
  const cancel = await call('PATCH', `/orders/${order.body.id}/cancel`, { token: buyer.token, body: { reason: 'Đổi ý' } });
  check('ORD-17', 'Khach huy don PENDING thanh cong', cancel.status === 200 && cancel.body.orderStatus === 'CANCELLED');
  const stockRestored = await getStock(pid);
  check('ORD-18', 'Huy don hoan lai ton kho chinh xac', stockRestored === stockBefore, `${stockBefore} vs ${stockRestored}`);
  const couponAfter = (await call('GET', '/admin/coupons?keyword=WELCOME10', { token: admin.token })).body.content[0].usedCount;
  check('ORD-19', 'Huy don tra lai luot dung ma giam gia', couponAfter === couponBefore - 1);
  const cancel2 = await call('PATCH', `/orders/${order.body.id}/cancel`, { token: buyer.token, body: {} });
  const adminCancel2 = await call('PATCH', `/admin/orders/${order.body.id}/status`, { token: admin.token, body: { status: 'CANCELLED' } });
  const stockAfter2 = await getStock(pid);
  check('ORD-20', 'Huy lan 2 bi tu choi va KHONG hoan kho lan nua', cancel2.status === 400 && adminCancel2.status === 400 && stockAfter2 === stockBefore);

  // ------------------------------------------------------------------
  group('5. Quy trinh xu ly don cua Admin');
  await call('POST', '/cart/items', { token: buyer.token, body: { productId: pid, quantity: 1 } });
  const o2 = (await call('POST', '/orders', { token: buyer.token, body: { addressId: addrId } })).body;
  check('FLOW-01', 'Don tu 2 trieu duoc mien phi giao hang', Number(o2.subtotal) >= 2000000 && Number(o2.shippingFee) === 0, `subtotal=${o2.subtotal} ship=${o2.shippingFee}`);
  const adminList = await call('GET', `/admin/orders?keyword=${o2.orderCode}`, { token: admin.token });
  check('FLOW-02', 'Admin tim kiem don theo ma', adminList.body.totalElements === 1);
  const skip = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'COMPLETED' } });
  check('FLOW-03', 'Khong cho nhay coc PENDING -> COMPLETED', skip.status === 400);
  const c1 = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'CONFIRMED' } });
  check('FLOW-04', 'Admin xac nhan don (CONFIRMED)', c1.body.orderStatus === 'CONFIRMED');
  const custCancelConfirmed = await call('PATCH', `/orders/${o2.id}/cancel`, { token: buyer.token, body: {} });
  check('FLOW-05', 'Khach khong huy duoc don da xac nhan', custCancelConfirmed.status === 400);
  const paidEarly = await call('PATCH', `/admin/orders/${o2.id}/payment`, { token: admin.token, body: { status: 'PAID' } });
  check('FLOW-06', 'Chua giao hang thi chua cho xac nhan thu tien COD', paidEarly.status === 400);
  const c2 = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'SHIPPING' } });
  check('FLOW-07', 'Admin cap nhat dang giao (SHIPPING)', c2.body.orderStatus === 'SHIPPING');
  const shipCancel = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'CANCELLED' } });
  check('FLOW-08', 'Khong huy duoc don dang giao', shipCancel.status === 400);
  const noPaid = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'COMPLETED' } });
  check('FLOW-09', 'Chua thu tien COD thi khong hoan tat duoc', noPaid.status === 400);
  const paid = await call('PATCH', `/admin/orders/${o2.id}/payment`, { token: admin.token, body: { status: 'PAID' } });
  check('FLOW-10', 'Admin xac nhan da thu tien COD', paid.body.paymentStatus === 'PAID' && !!paid.body.payment.paidAt);
  const done = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'COMPLETED' } });
  check('FLOW-11', 'Admin hoan tat don (COMPLETED)', done.body.orderStatus === 'COMPLETED' && done.body.histories.length === 4);
  const cancelDone = await call('PATCH', `/admin/orders/${o2.id}/status`, { token: admin.token, body: { status: 'CANCELLED' } });
  check('FLOW-12', 'Khong the huy don da hoan tat', cancelDone.status === 400);
  const note = await call('PATCH', `/admin/orders/${o2.id}/note`, { token: admin.token, body: { adminNote: 'Ghi chú nội bộ' } });
  const custSeeNote = await call('GET', `/orders/${o2.id}`, { token: buyer.token });
  check('FLOW-13', 'Ghi chu noi bo admin khong lo cho khach hang', note.body.adminNote === 'Ghi chú nội bộ' && custSeeNote.body.adminNote === null);

  // ------------------------------------------------------------------
  group('6. Danh gia san pham');
  const elig = await call('GET', `/reviews/eligibility?productId=${pid}`, { token: buyer.token });
  check('REV-01', 'Khach da mua (don COMPLETED) duoc phep danh gia', elig.body.canReview === true);
  const rv = await call('POST', '/reviews', { token: buyer.token, body: { productId: pid, rating: 5, comment: 'Máy tốt, giao nhanh' } });
  check('REV-02', 'Tao danh gia 5 sao', rv.status === 201 && rv.body.rating === 5);
  const rvDup = await call('POST', '/reviews', { token: buyer.token, body: { productId: pid, rating: 4 } });
  check('REV-03', 'Moi khach chi danh gia 1 lan / san pham (409)', rvDup.status === 409);
  const rvEdit = await call('PUT', `/reviews/${rv.body.id}`, { token: buyer.token, body: { rating: 4, comment: 'Sửa đánh giá' } });
  check('REV-04', 'Khach sua danh gia cua minh', rvEdit.body.rating === 4);
  const rvOther = await call('PUT', `/reviews/${rv.body.id}`, { token: cust.token, body: { rating: 1 } });
  check('REV-05', 'Khach khac khong sua duoc danh gia (404)', rvOther.status === 404);
  const rvNotBought = await call('POST', '/reviews', { token: cust.token, body: { productId: pid, rating: 1 } });
  check('REV-06', 'Chua mua san pham thi khong duoc danh gia (403)', rvNotBought.status === 403);
  const hide = await call('PATCH', `/admin/reviews/${rv.body.id}/visible`, { token: admin.token, body: { value: false } });
  const pubReviews = await call('GET', `/products/${pid}/reviews`);
  check('REV-07', 'Admin an danh gia -> khong hien thi cong khai', hide.body.visible === false && pubReviews.body.reviews.content.every((r) => r.id !== rv.body.id));
  await call('PATCH', `/admin/reviews/${rv.body.id}/visible`, { token: admin.token, body: { value: true } });
  const pubReviews2 = await call('GET', `/products/${pid}/reviews`);
  check('REV-08', 'Admin hien lai danh gia', pubReviews2.body.reviews.content.some((r) => r.id === rv.body.id));

  // ------------------------------------------------------------------
  group('7. Chong dat vuot ton kho (dong thoi)');
  await call('PATCH', `/admin/products/${pid}/stock`, { token: admin.token, body: { stockQuantity: 1 } });
  const u1 = await login((await registerUser('c1')).cred);
  const u2 = await login((await registerUser('c2')).cred);
  const a1 = await addAddress(u1.token);
  const a2 = await addAddress(u2.token);
  const ca = await call('POST', '/cart/items', { token: u1.token, body: { productId: pid, quantity: 1 } });
  const cb = await call('POST', '/cart/items', { token: u2.token, body: { productId: pid, quantity: 1 } });
  check('STK-01', 'Hai khach cung them san pham chi con 1 chiec vao gio', ca.status === 200 && cb.status === 200);
  const [r1, r2] = await Promise.all([
    call('POST', '/orders', { token: u1.token, body: { addressId: a1 } }),
    call('POST', '/orders', { token: u2.token, body: { addressId: a2 } }),
  ]);
  const okCount = [r1, r2].filter((r) => r.status === 201).length;
  check('STK-02', 'Dat dong thoi: chi 1 don thanh cong, don con lai bi tu choi', okCount === 1 && [r1, r2].some((r) => r.status === 400), `${r1.status}/${r2.status}`);
  const finalStock = await getStock(pid);
  check('STK-03', 'Ton kho khong bi am (= 0)', finalStock === 0, `stock=${finalStock}`);
  const winner = r1.status === 201 ? { o: r1.body, t: u1.token } : { o: r2.body, t: u2.token };
  await call('PATCH', `/orders/${winner.o.id}/cancel`, { token: winner.t, body: {} });
  check('STK-04', 'Huy don hoan kho ve 1', (await getStock(pid)) === 1);

  // ------------------------------------------------------------------
  group('8. Quan ly nguoi dung');
  const selfLock = await call('PATCH', `/admin/users/${admin.user.id}/active`, { token: admin.token, body: { value: false } });
  check('USR-01', 'Admin khong the tu khoa tai khoan dang dung', selfLock.status === 400);
  const lock = await call('PATCH', `/admin/users/${u1.user.id}/active`, { token: admin.token, body: { value: false } });
  check('USR-02', 'Admin khoa tai khoan khach hang', lock.body.active === false);
  const lockedCall = await call('GET', '/users/me', { token: u1.token });
  check('USR-03', 'Token cua tai khoan bi khoa bi tu choi ngay (401 ACCOUNT_LOCKED)', lockedCall.status === 401 && lockedCall.body.code === 'ACCOUNT_LOCKED');
  const lockedLogin = await call('POST', '/auth/login', { body: { email: u1.user.email, password: 'Test1234' } });
  check('USR-04', 'Tai khoan bi khoa khong dang nhap duoc (403)', lockedLogin.status === 403);
  const unlock = await call('PATCH', `/admin/users/${u1.user.id}/active`, { token: admin.token, body: { value: true } });
  check('USR-05', 'Admin mo khoa tai khoan', unlock.body.active === true);
  const userDetail = await call('GET', `/admin/users/${buyer.user.id}`, { token: admin.token });
  const userOrders = await call('GET', `/admin/users/${buyer.user.id}/orders`, { token: admin.token });
  check('USR-06', 'Admin xem chi tiet + lich su don cua khach', userDetail.body.orderCount >= 2 && userOrders.body.totalElements >= 2);

  // ------------------------------------------------------------------
  group('9. Ma giam gia & Dashboard');
  const code = `T${Date.now().toString().slice(-8)}`;
  const cpn = await call('POST', '/admin/coupons', {
    token: admin.token,
    body: { code, description: 'test', discountType: 'FIXED', discountValue: 100000, minOrderValue: 0, usageLimit: 1, startDate: '2024-01-01T00:00:00', endDate: '2030-01-01T00:00:00', active: true },
  });
  check('CPN-01', 'Admin tao ma giam gia co dinh', cpn.status === 201 && cpn.body.state === 'ACTIVE');
  const badCpn = await call('POST', '/admin/coupons', {
    token: admin.token,
    body: { code: `${code}X`, discountType: 'PERCENT', discountValue: 150, minOrderValue: 0, startDate: '2024-01-01T00:00:00', endDate: '2030-01-01T00:00:00' },
  });
  check('CPN-02', 'Giam theo % > 100 bi tu choi', badCpn.status === 400);
  const offCpn = await call('PATCH', `/admin/coupons/${cpn.body.id}/active`, { token: admin.token, body: { value: false } });
  check('CPN-03', 'Admin tat ma giam gia', offCpn.body.state === 'INACTIVE');
  const delCpn = await call('DELETE', `/admin/coupons/${cpn.body.id}`, { token: admin.token });
  check('CPN-04', 'Admin xoa ma chua dung', delCpn.status === 200);

  const dash = await call('GET', '/admin/dashboard', { token: admin.token });
  check('DASH-01', 'Dashboard tra du lieu thong ke', dash.status === 200 && dash.body.totalProducts >= 15 && dash.body.monthlyRevenue.length === 12);
  check('DASH-02', 'Doanh thu > 0 sau khi co don COMPLETED + PAID', Number(dash.body.totalRevenue) > 0);
  check('DASH-03', 'Co thong ke so don theo trang thai', dash.body.orderStatusCounts.COMPLETED >= 1 && dash.body.orderStatusCounts.CANCELLED >= 1);
  check('DASH-04', 'Co danh sach ban chay va ton kho thap', Array.isArray(dash.body.bestSellers) && dash.body.bestSellers.length > 0 && Array.isArray(dash.body.lowStockProducts));

  // ------------------------------------------------------------------
  group('10. Don dep du lieu test');
  const delProd = await call('DELETE', `/admin/products/${pid}`, { token: admin.token });
  check('CLN-01', 'San pham da co don hang -> chuyen ngung kinh doanh thay vi xoa', delProd.status === 200 && /ngừng kinh doanh/.test(delProd.body.message));
  const tmp = await call('POST', '/admin/products', { token: admin.token, body: { ...productBody, sku: `${sku}-DEL`, name: `Temp ${sku}` } });
  const delTmp = await call('DELETE', `/admin/products/${tmp.body.id}`, { token: admin.token });
  check('CLN-02', 'San pham chua co don hang bi xoa that', delTmp.status === 200 && (await call('GET', `/admin/products/${tmp.body.id}`, { token: admin.token })).status === 404);

  // ------------------------------------------------------------------
  const passed = results.filter((r) => r.pass).length;
  console.log(`\nTONG KET: ${passed}/${results.length} PASS`);
  const fs = await import('node:fs');
  fs.writeFileSync(new URL('./api-e2e-result.json', import.meta.url), JSON.stringify({ runAt: new Date().toISOString(), api: API, passed, total: results.length, results }, null, 2));
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error('LOI KHI CHAY TEST:', e);
  process.exit(2);
});
