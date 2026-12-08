import type { ApiEnvelope, AuthResponse, AuthTokens } from '@storyverse/shared';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

const ACCESS = 'sv-access';
const REFRESH = 'sv-refresh';
export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS);
  },
  get refresh() {
    return localStorage.getItem(REFRESH);
  },
  set(t: AuthTokens) {
    localStorage.setItem(ACCESS, t.accessToken);
    localStorage.setItem(REFRESH, t.refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  },
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

const http = axios.create({ baseURL: API_URL, timeout: 15_000 });

http.interceptors.request.use((cfg) => {
  if (tokens.access) cfg.headers.Authorization = `Bearer ${tokens.access}`;
  return cfg;
});

let refreshing: Promise<boolean> | null = null;
async function refreshTokens(): Promise<boolean> {
  const refreshToken = tokens.refresh;
  if (refreshToken) {
    try {
      const res = await axios.post<ApiEnvelope<AuthResponse>>(`${API_URL}/auth/refresh`, {
        refreshToken,
      });
      if (res.data.success) {
        tokens.set(res.data.data.tokens);
        return true;
      }
    } catch {
      // fall through to logout
    }
  }
  tokens.clear();
  window.dispatchEvent(new Event('sv:logout'));
  return false;
}

// Access tokens live 15 minutes: on a 401, rotate once and retry the request.
http.interceptors.response.use(undefined, async (error: AxiosError<ApiEnvelope<unknown>>) => {
  const cfg = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  if (
    error.response?.status === 401 &&
    cfg &&
    !cfg._retried &&
    tokens.refresh &&
    !cfg.url?.startsWith('/auth/')
  ) {
    cfg._retried = true;
    refreshing ??= refreshTokens().finally(() => (refreshing = null));
    if (await refreshing) return http(cfg);
  }
  const body = error.response?.data;
  if (body && body.success === false) {
    throw new ApiError(body.error.statusCode, body.error.message, body.error.details);
  }
  throw new ApiError(error.response?.status ?? 0, error.message);
});

const unwrap = async <T>(req: Promise<{ data: ApiEnvelope<T> }>): Promise<T> => {
  const { data } = await req;
  if (!data.success) throw new ApiError(data.error.statusCode, data.error.message);
  return data.data;
};

export const api = {
  get: <T>(url: string, params?: object) => unwrap<T>(http.get(url, { params })),
  post: <T>(url: string, body?: unknown) => unwrap<T>(http.post(url, body)),
  put: <T>(url: string, body?: unknown) => unwrap<T>(http.put(url, body)),
};
