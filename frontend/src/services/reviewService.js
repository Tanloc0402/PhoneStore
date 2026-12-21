import api from './api';

const reviewService = {
  getProductReviews: (productId, page = 0, size = 5) =>
    api.get(`/products/${productId}/reviews`, { params: { page, size } }).then((r) => r.data),
  eligibility: (productId) => api.get('/reviews/eligibility', { params: { productId } }).then((r) => r.data),
  create: (data) => api.post('/reviews', data).then((r) => r.data),
  update: (id, data) => api.put(`/reviews/${id}`, data).then((r) => r.data),
};

export default reviewService;
