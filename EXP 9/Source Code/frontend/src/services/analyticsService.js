import api from './api.js';

export const analyticsService = {
  getDashboard: (params = {}) => api.get('/analytics/dashboard', { params }).then((r) => r.data),
  getDepartments: (params = {}) => api.get('/analytics/departments', { params }).then((r) => r.data),
  getPriorities: (params = {}) => api.get('/analytics/priorities', { params }).then((r) => r.data),
  getCategories: (params = {}) => api.get('/analytics/categories', { params }).then((r) => r.data),
  getRecent: (params = {}) => api.get('/analytics/recent', { params }).then((r) => r.data),
  getIndexes: () => api.get('/analytics/indexes').then((r) => r.data),
};
