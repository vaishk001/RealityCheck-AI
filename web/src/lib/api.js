import axios from 'axios';

const TOKEN_STORAGE_KEY = 'rc_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 25000
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth endpoints
export async function registerAccount(payload) {
  const res = await api.post('/api/auth/register', payload);
  return res.data;
}

export async function loginAccount(payload) {
  const res = await api.post('/api/auth/login', payload);
  return res.data;
}

export async function loginDemoAccount() {
  const res = await api.post('/api/auth/demo');
  return res.data;
}

export async function getCurrentUserProfile() {
  const res = await api.get('/api/auth/me');
  return res.data;
}

export async function updateUserProfile(payload) {
  const res = await api.patch('/api/auth/me', payload);
  return res.data;
}

// Scan endpoints
export async function scanText(text) {
  const res = await api.post('/api/scan-text', { text });
  return res.data;
}

export async function scanUrl(url) {
  const res = await api.post('/api/scan-url', { url });
  return res.data;
}

export async function scanEmail(payload) {
  const res = await api.post('/api/scan-email', payload);
  return res.data;
}

export async function scanFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await api.post('/api/scan-file', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });

  return res.data;
}

// History & stats endpoints
export async function getHistory(params = {}) {
  const query = typeof params === 'number' ? { limit: params } : params;
  const res = await api.get('/api/history', { params: query });
  return res.data;
}

export async function getHistoryStats() {
  const res = await api.get('/api/history/stats');
  return res.data;
}

export async function getHistoryItem(id) {
  const res = await api.get(`/api/history/${id}`);
  return res.data;
}

export async function toggleHistoryBookmark(id) {
  const res = await api.patch(`/api/history/${id}/bookmark`);
  return res.data;
}

export async function deleteHistoryItem(id) {
  const res = await api.delete(`/api/history/${id}`);
  return res.data;
}

// System status & community threats
export async function getSystemStatus() {
  const res = await api.get('/api/status');
  return res.data;
}

export async function getBackendHealth() {
  const res = await api.get('/health');
  return res.data;
}

export async function getThreats(params = {}) {
  const res = await api.get('/api/threats', { params });
  return res.data;
}

export async function reportThreat(payload) {
  const res = await api.post('/api/report', payload);
  return res.data;
}

export async function voteThreat(id) {
  const res = await api.post(`/api/threats/${id}/vote`);
  return res.data;
}
