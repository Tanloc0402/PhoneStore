/**
 * Tao don hang demo THONG QUA API (dung dung quy trinh nghiep vu: gio hang -> dat COD -> admin xu ly).
 * Muc dich: Dashboard / Thong ke co du lieu khi trinh dien. Khong ghi truc tiep vao database.
 *
 *   node tests/seed-demo-orders.mjs
 */
const API = process.argv[2] || 'http://localhost:8080/api';

async function call(method, path, token, body) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${data?.message}`);
  return data;
}

const login = async (email, password) => (await call('POST', '/auth/login', null, { email, password })).accessToken;

async function placeOrder(token, addressId, items, couponCode) {
  for (const [productId, quantity] of items) await call('POST', '/cart/items', token, { productId, quantity });
  return call('POST', '/orders', token, { addressId, couponCode, customerNote: null });
}

async function advance(admin, orderId, target) {
  const steps = { CONFIRMED: ['CONFIRMED'], SHIPPING: ['CONFIRMED', 'SHIPPING'], COMPLETED: ['CONFIRMED', 'SHIPPING', 'PAID', 'COMPLETED'], CANCELLED: ['CANCELLED'] }[target] || [];
  for (const s of steps) {
    if (s === 'PAID') await call('PATCH', `/admin/orders/${orderId}/payment`, admin, { status: 'PAID' });
    else await call('PATCH', `/admin/orders/${orderId}/status`, admin, { status: s, note: s === 'CANCELLED' ? 'Khách đổi ý (dữ liệu demo)' : null });
  }
}

async function main() {
  const admin = await login('admin@phonestore.vn', 'Admin@123');
  const cust = await login('customer@phonestore.vn', 'Customer@123');
  const addr = (await call('GET', '/addresses', cust))[0].id;

  // Mot khach hang demo thu hai
  let cust2;
  try {
    cust2 = (await call('POST', '/auth/register', null, { fullName: 'Trần Thị Bình', email: 'binh.tran@phonestore.vn', phone: '0900000003', password: 'Customer@123' })).accessToken;
  } catch {
    cust2 = await login('binh.tran@phonestore.vn', 'Customer@123');
  }
  const addrs2 = await call('GET', '/addresses', cust2);
  const addr2 = addrs2[0]?.id || (await call('POST', '/addresses', cust2, {
    recipientName: 'Trần Thị Bình', phone: '0900000003', province: 'Hà Nội', district: 'Quận Cầu Giấy', ward: 'Phường Dịch Vọng', streetAddress: '25 Xuân Thủy', isDefault: true,
  })).id;

  const plan = [
    [cust, addr, [[1, 1]], 'FLAGSHIP1TR', 'COMPLETED'],
    [cust2, addr2, [[6, 1]], null, 'COMPLETED'],
    [cust, addr, [[14, 2]], null, 'COMPLETED'],
    [cust2, addr2, [[11, 1]], 'GIAM300K', 'SHIPPING'],
    [cust, addr, [[9, 1]], null, 'CONFIRMED'],
    [cust2, addr2, [[19, 1]], null, 'CANCELLED'],
    [cust, addr, [[3, 1]], 'WELCOME10', 'PENDING'],
  ];
  for (const [token, address, items, coupon, target] of plan) {
    const order = await placeOrder(token, address, items, coupon);
    await advance(admin, order.id, target);
    console.log(`${order.orderCode}  ${target.padEnd(9)}  ${order.totalAmount}`);
  }
  await call('POST', '/reviews', cust, { productId: 1, rating: 5, comment: 'Máy đẹp, camera chụp rất nét, giao hàng nhanh. Rất hài lòng!' });
  await call('POST', '/reviews', cust2, { productId: 6, rating: 4, comment: 'Bút S Pen tiện lợi, pin trâu. Giá hơi cao nhưng xứng đáng.' });
  await call('POST', '/reviews', cust, { productId: 14, rating: 5, comment: 'Trong tầm giá rất đáng mua, màn hình đẹp.' });
  console.log('Da tao don hang va danh gia demo.');
}

main().catch((e) => { console.error(e.message); process.exit(1); });
