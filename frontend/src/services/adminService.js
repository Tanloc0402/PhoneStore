import api, { cleanParams } from './api';

/** Tat ca API quan tri (Backend chi cho phep role ADMIN). */
const get = (url, params) => api.get(url, { params: cleanParams(params) }).then((r) => r.data);

/** Tao bo ham CRUD cho cac tai nguyen co cau truc giong nhau. */
const crud = (base) => ({
  search: (params) => get(base, params),
  get: (id) => get(`${base}/${id}`),
  create: (data) => api.post(base, data).then((r) => r.data),
  update: (id, data) => api.put(`${base}/${id}`, data).then((r) => r.data),
  setActive: (id, value) => api.patch(`${base}/${id}/active`, { value }).then((r) => r.data),
  remove: (id) => api.delete(`${base}/${id}`).then((r) => r.data),
});

const adminService = {
  dashboard: (year) => get('/admin/dashboard', { year }),

  products: {
    ...crud('/admin/products'),
    updateStock: (id, stockQuantity) => api.patch(`/admin/products/${id}/stock`, { stockQuantity }).then((r) => r.data),
    setFeatured: (id, value) => api.patch(`/admin/products/${id}/featured`, { value }).then((r) => r.data),
    uploadImage: (file) => {
      const form = new FormData();
      form.append('file', file);
      return api.post('/admin/products/upload-image', form).then((r) => r.data);
    },
  },
  brands: crud('/admin/brands'),
  categories: crud('/admin/categories'),
  coupons: crud('/admin/coupons'),

  orders: {
    search: (params) => get('/admin/orders', params),
    get: (id) => get(`/admin/orders/${id}`),
    updateStatus: (id, status, note) => api.patch(`/admin/orders/${id}/status`, { status, note }).then((r) => r.data),
    updatePayment: (id, status, note) => api.patch(`/admin/orders/${id}/payment`, { status, note }).then((r) => r.data),
    updateNote: (id, adminNote) => api.patch(`/admin/orders/${id}/note`, { adminNote }).then((r) => r.data),
  },

  users: {
    search: (params) => get('/admin/users', params),
    get: (id) => get(`/admin/users/${id}`),
    orders: (id, params) => get(`/admin/users/${id}/orders`, params),
    setActive: (id, value) => api.patch(`/admin/users/${id}/active`, { value }).then((r) => r.data),
  },

  reviews: {
    search: (params) => get('/admin/reviews', params),
    setVisible: (id, value) => api.patch(`/admin/reviews/${id}/visible`, { value }).then((r) => r.data),
  },
};

export default adminService;
