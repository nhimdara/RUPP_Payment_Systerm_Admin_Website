const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'https://rupp-payment-systerm-backend-1.onrender.com'
).replace(/\/+$/, '');

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'rupp_access_token',
  REFRESH_TOKEN: 'rupp_refresh_token',
  USER: 'rupp_user',
};

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
    refreshToken: localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
  };
}

export function setStoredAuth({ accessToken, refreshToken, user }) {
  if (accessToken) localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  if (refreshToken) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  if (user) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearStoredAuth();
        return null;
      }
      const json = await res.json();
      if (json?.success && json?.data?.accessToken) {
        setStoredAuth(json.data);
        return json.data.accessToken;
      }
      clearStoredAuth();
      return null;
    } catch {
      clearStoredAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

function buildErrorMessage(json, fallback) {
  if (!json) return fallback;
  const base = json.message || fallback;
  if (json.errors && typeof json.errors === 'object') {
    const details = Object.entries(json.errors)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    if (details) return `${base} (${details})`;
  }
  return base;
}

export async function apiRequest(path, options = {}, _retried = false) {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(options.headers || {});

  if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken && !options.skipAuth) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (options.idempotent) {
    headers.set('Idempotency-Key', newIdempotencyKey());
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Cannot reach the payment server (${API_BASE}). If the server is waking up or redeploying, please wait a few seconds and try again.`,
      0
    );
  }

  if (res.status === 401 && !options.skipAuth && !_retried) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest(path, options, true);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    if (!res.ok) {
      throw new ApiError(`Failed to download PDF (${res.status})`, res.status);
    }
    return res.blob();
  }

  let json = null;
  if (contentType.includes('application/json')) {
    json = await res.json().catch(() => null);
  }

  if (!res.ok || (json && json.success === false)) {
    const msg = buildErrorMessage(json, `Request failed with status ${res.status}`);
    throw new ApiError(msg, res.status, json?.errors || null);
  }

  return json ? json.data : null;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: (path, body, options) =>
    apiRequest(path, { ...options, method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
  downloadPdf: async (path, filename = 'receipt.pdf') => {
    const blob = await apiRequest(path, { method: 'GET' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  openPdfInTab: async (path) => {
    const blob = await apiRequest(path, { method: 'GET' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  },
};
