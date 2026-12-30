const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function parseResponse(res) {
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    throw new ApiError(data.message || 'Something went wrong. Please try again.', res.status, data.errors || []);
  }
  return data;
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...options,
  });
  return parseResponse(res);
}

function jsonRequest(method, path, body) {
  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
}

export function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== false) {
      query.set(key, String(value));
    }
  });
  const string = query.toString();
  return string ? `?${string}` : '';
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body) => jsonRequest('POST', path, body),
  put: (path, body) => jsonRequest('PUT', path, body),
  patch: (path, body) => jsonRequest('PATCH', path, body),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: async (files) => {
    const form = new FormData();
    Array.from(files).forEach((file) => form.append('images', file));
    return request('/uploads', { method: 'POST', body: form });
  },
};

export const apiBase = BASE;
