import api from './api';

const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }).then((r) => r.data),
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/users/me').then((r) => r.data),
  updateProfile: (data) => api.put('/users/me', data).then((r) => r.data),
  changePassword: (data) => api.put('/users/me/password', data).then((r) => r.data),
};

export default authService;
