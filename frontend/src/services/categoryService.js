import api from './api';

const categoryService = {
  getActive: () => api.get('/categories').then((r) => r.data),
};

export default categoryService;
