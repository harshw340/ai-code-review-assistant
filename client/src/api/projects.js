import { api } from './axios.js';

export const list = () => api.get('/projects');
export const create = (data) => api.post('/projects', data);
export const get = (id) => api.get(`/projects/${id}`);
export const update = (id, data) => api.put(`/projects/${id}`, data);
export const remove = (id) => api.delete(`/projects/${id}`);
