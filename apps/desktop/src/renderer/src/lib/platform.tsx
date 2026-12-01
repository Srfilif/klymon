import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PlatformProfileModel, PlatformStatusModel } from '@klymon/shared-types';
import { errorMessage, invoke, useEvent } from './api';

export interface ProfileLinks {
  /** Canonical web URL to share (klymon.gg in production, API JSON in dev). */
  shareUrl: string;
  /** Direct API URL for the public JSON profile. Always works. */
  apiUrl: string;
}

interface PlatformContextValue {
  status: PlatformStatusModel | null;
  profile: PlatformProfileModel | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  signedIn: boolean;
  refresh: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  login: (identifier: string, password: string, totpCode?: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateBio: (bio: string | null) => Promise<PlatformProfileModel>;
  profileLinks: (username?: string | null) => ProfileLinks | null;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const WEB_PROFILE_HOST = 'https://klymon.gg';

function buildLinks(apiUrl: string, username: string): ProfileLinks {
  const base = apiUrl.replace(/\/$/, '');
  const apiProfile = `${base}/v1/users/${encodeURIComponent(username)}`;
  const isLocal = /localhost|127\.0\.0\.1|192\.168\.|10\./.test(base);
  return {
    shareUrl: isLocal ? apiProfile : `${WEB_PROFILE_HOST}/u/${encodeURIComponent(username)}`,
    apiUrl: apiProfile,
  };
}

export function PlatformProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [status, setStatus] = useState<PlatformStatusModel | null>(null);
  const [profile, setProfile] = useState<PlatformProfileModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      setProfile(await invoke('platform:me'));
    } catch (error) {
      // Signed-in but unreachable: keep the session, surface the error so the
      // UI can offer cached username/id from status instead of failing blank.
      setProfile(null);
      setProfileError(errorMessage(error));
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    const current = await invoke('platform:status');
    setStatus(current);
    if (current.signedIn) {
      await refreshProfile();
    } else {
      setProfile(null);
      setProfileError(null);
    }
  }, [refreshProfile]);

  useEffect(() => {
    refresh()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [refresh]);

  // The API URL lives in settings: a server change means a new session scope.
  useEvent('data:changed', ({ scope }) => {
    if (scope === 'settings') void refresh();
  });

  const login = useCallback(
    async (identifier: string, password: string, totpCode?: string) => {
      await invoke('platform:login', { identifier, password, ...(totpCode ? { totpCode } : {}) });
      await refresh();
    },
    [refresh],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await invoke('platform:register', { username, email, password });
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await invoke('platform:logout');
    await refresh();
  }, [refresh]);

  const updateBio = useCallback(async (bio: string | null) => {
    const next = await invoke('platform:update-profile', { bio });
    setProfile(next);
    return next;
  }, []);

  const profileLinks = useCallback(
    (username?: string | null): ProfileLinks | null => {
      const name = username ?? profile?.username ?? status?.username;
      const apiUrl = status?.apiUrl;
      if (!name || !apiUrl) return null;
      return buildLinks(apiUrl, name);
    },
    [profile?.username, status?.apiUrl, status?.username],
  );

  const value = useMemo<PlatformContextValue>(
    () => ({
      status,
      profile,
      loading,
      profileLoading,
      profileError,
      signedIn: status?.signedIn ?? false,
      refresh,
      refreshProfile,
      login,
      register,
      logout,
      updateBio,
      profileLinks,
    }),
    [status, profile, loading, profileLoading, profileError, refresh, refreshProfile, login, register, logout, updateBio, profileLinks],
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const value = useContext(PlatformContext);
  if (!value) throw new Error('usePlatform must be used inside PlatformProvider');
  return value;
}

/** Standalone helper for places without the provider (tests, deep links). */
export function buildProfileShareUrl(apiUrl: string, username: string): ProfileLinks {
  return buildLinks(apiUrl, username);
}
