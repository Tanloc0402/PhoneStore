import api, { cleanParams } from './api';

const orderService = {
  /** Backend tinh tien truoc khi dat (khong tin gia tri tien tu Frontend). */
  preview: (couponCode, cartItemIds) => api.post('/orders/preview', { couponCode, cartItemIds }).then((r) => r.data),
  place: (data) => api.post('/orders', data).then((r) => r.data),
  myOrders: (params) => api.get('/orders', { params: cleanParams(params) }).then((r) => r.data),
  getMyOrder: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancel: (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};

export default orderService;
