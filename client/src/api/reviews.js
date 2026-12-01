import { api } from './axios.js';

export const create = ({ projectId, language, code }) =>
  api.post('/reviews', { projectId, language, code });

export const list = (params) => api.get('/reviews', { params });

export const get = (id) => api.get(`/reviews/${id}`);

export const remove = (id) => api.delete(`/reviews/${id}`);
