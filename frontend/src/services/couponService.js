import api from './api';

const couponService = {
  getAvailable: () => api.get('/coupons/available').then((r) => r.data),
};

export default couponService;
