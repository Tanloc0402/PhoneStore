import api, { cleanParams } from './api';

const productService = {
  search: (params) => api.get('/products', { params: cleanParams(params) }).then((r) => r.data),
  getById: (id) => api.get(`/products/${id}`).then((r) => r.data),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`).then((r) => r.data),
  getRelated: (id, limit = 4) => api.get(`/products/${id}/related`, { params: { limit } }).then((r) => r.data),
};

export default productService;
