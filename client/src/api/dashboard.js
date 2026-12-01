import { api } from './axios.js';

export const stats = () => api.get('/dashboard/stats');
