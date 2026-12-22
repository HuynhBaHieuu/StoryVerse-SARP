import type { AuthResponse, LoginInput, RegisterInput, UserDto } from '@storyverse/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { api, tokens } from './api';

interface AuthState {
  user: UserDto | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<UserDto>;
  register: (input: RegisterInput) => Promise<UserDto>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  // Google OAuth callback lands on /dang-nhap#access=…&refresh=…
  if (location.hash.startsWith('#access=')) {
    const params = new URLSearchParams(location.hash.slice(1));
    tokens.set({ accessToken: params.get('access')!, refreshToken: params.get('refresh')! });
    history.replaceState(null, '', location.pathname);
  }

  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<UserDto>('/me'),
    enabled: !!tokens.access,
    retry: false,
    staleTime: 5 * 60_000,
  });

  const reset = useCallback(() => {
    tokens.clear();
    qc.setQueryData(['me'], null);
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
  }, [qc]);

  useEffect(() => {
    window.addEventListener('sv:logout', reset);
    return () => window.removeEventListener('sv:logout', reset);
  }, [reset]);

  const start = useCallback(
    (res: AuthResponse) => {
      tokens.set(res.tokens);
      qc.setQueryData(['me'], res.user);
      // Progress-dependent data (spoiler visibility!) must be refetched for the new viewer.
      qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      return res.user;
    },
    [qc],
  );

  const value = useMemo<AuthState>(
    () => ({
      user: tokens.access ? (me.data ?? null) : null,
      isLoading: !!tokens.access && me.isLoading,
      login: async (input) => start(await api.post<AuthResponse>('/auth/login', input)),
      register: async (input) => start(await api.post<AuthResponse>('/auth/register', input)),
      // Sign out here first, then tell the API: waiting on it let a reload (or a slow network)
      // keep the viewer signed in.
      logout: () => {
        const refreshToken = tokens.refresh;
        reset();
        if (refreshToken) api.post('/auth/logout', { refreshToken }).catch(() => undefined);
      },
    }),
    [me.data, me.isLoading, start, reset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
