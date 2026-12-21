import api from './api';

const brandService = {
  getActive: () => api.get('/brands').then((r) => r.data),
};

export default brandService;
