/**
 * Base API client — wraps fetch with auth headers and standard error handling.
 *
 * All service modules should call `apiFetch` instead of `fetch` directly so
 * that auth tokens are injected automatically and 401s trigger a token refresh.
 */

import API_BASE_URL from '@/lib/config';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getAccessToken(): string | null {
  return localStorage.getItem('accessToken');
}

function setTokens(accessToken: string, refreshToken?: string) {
  localStorage.setItem('accessToken', accessToken);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

// Deduplicate concurrent refresh attempts: parallel 401s share one in-flight
// refresh promise so we don't fire multiple /refresh calls or race the rotated
// refresh token (the second call would fail with a now-invalidated token).
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearTokens();
        return null;
      }
      const data = await res.json();
      setTokens(data.data.accessToken, data.data.refreshToken);
      return data.data.accessToken;
    } catch {
      clearTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(options.headers as Record<string, string>),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let code = 'UNKNOWN_ERROR';
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
      message = body?.error?.message ?? message;
    } catch { /* ignore parse errors */ }

    // Session-expired flow: only when the access/refresh token is no longer
    // valid. Other 401s (e.g. INVALID_CREDENTIALS on login) fall through so
    // callers can display the error inline.
    if (retry && (code === 'TOKEN_EXPIRED' || code === 'REFRESH_TOKEN_EXPIRED')) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        return apiFetch<T>(path, options, false);
      }
      // refreshAccessToken() already cleared tokens; also drop the cached
      // user so AuthContext.getCurrentUser() returns null on reload and
      // the login screen renders cleanly instead of a phantom session.
      localStorage.removeItem('user');
      window.location.replace('/');
      throw new ApiError(res.status, code, 'Session expired');
    }

    throw new ApiError(res.status, code, message);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

export { setTokens, clearTokens, getAccessToken };
