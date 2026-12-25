import axios from 'axios';
import { logClientError } from './clientLogger';

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

// Simple short-lived GET cache for performance optimization
const memoryCache = new Map();
const CACHE_TTL_MS = 15000;

export async function cachedGet(url, params = {}) {
  const key = `${url}?${JSON.stringify(params)}`;
  const cached = memoryCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }
  const { data } = await api.get(url, { params });
  memoryCache.set(key, { data, ts: Date.now() });
  return data;
}

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fh_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    logClientError(error?.config?.url || 'API', error);
    return Promise.reject(error);
  }
);

export default api;
