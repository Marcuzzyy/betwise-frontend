const BASE = '/api';

function token() { return localStorage.getItem('bw_token'); }

export async function api(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(opts.headers || {})
    }
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  return res.json();
}

export const auth = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (fullName, email, password) =>
    api('/auth/register', { method: 'POST', body: JSON.stringify({ fullName, email, password }) }),
  me: () => api('/me'),
  save: (t, u) => { localStorage.setItem('bw_token', t); localStorage.setItem('bw_user', JSON.stringify(u)); },
  logout: () => { localStorage.removeItem('bw_token'); localStorage.removeItem('bw_user'); },
  user: () => { try { return JSON.parse(localStorage.getItem('bw_user')); } catch { return null; } }
};
