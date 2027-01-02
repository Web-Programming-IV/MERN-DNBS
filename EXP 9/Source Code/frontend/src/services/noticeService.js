import api from './api.js';

export const noticeService = {
  getHealth: () => api.get('/health').then((r) => r.data),
  getMeta: () => api.get('/notices/meta').then((r) => r.data),
  getPublic: (limit = 6) => api.get('/notices/public', { params: { limit } }).then((r) => r.data),
  list: (params = {}) => api.get('/notices', { params }).then((r) => r.data),
  listAdvanced: (params = {}) => api.get('/notices/advanced', { params }).then((r) => r.data),
  stats: () => api.get('/notices/stats').then((r) => r.data),
  getById: (id) => api.get(`/notices/${id}`).then((r) => r.data),
  create: (payload) => api.post('/notices', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/notices/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/notices/${id}`).then((r) => r.data),
};
