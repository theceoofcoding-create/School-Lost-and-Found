'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { PublicAdminUser, School } from '@/types/domain';

export interface ProviderStatus {
  database: string;
  ai: string;
}

interface AdminContextValue {
  admin: PublicAdminUser | null;
  school: School | null;
  providers: ProviderStatus;
  loading: boolean;
  pendingClaimsCount: number;
  refreshAdmin: () => Promise<void>;
  refreshPendingClaims: () => Promise<void>;
  setSchool: (updated: School) => void;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<PublicAdminUser | null>(null);
  const [school, setSchoolState] = useState<School | null>(null);
  const [providers, setProviders] = useState<ProviderStatus>({
    database: 'local',
    ai: 'mock',
  });
  const [pendingClaimsCount, setPendingClaimsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshPendingClaims = useCallback(async () => {
    try {
      const res = await fetch('/api/claims?status=pending', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.claims)) {
        setPendingClaimsCount(data.claims.length);
      }
    } catch {
      // Quietly ignore transient count refresh failures
    }
  }, []);

  const refreshAdmin = useCallback(async () => {
    try {
      const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!meRes.ok) {
        setAdmin(null);
        setSchoolState(null);
        router.replace('/login');
        return;
      }

      const meData = await meRes.json();
      if (meData.providers) {
        setProviders({
          database: String(meData.providers.database ?? 'local'),
          ai: String(meData.providers.ai ?? 'mock'),
        });
      }

      if (!meData.admin) {
        setAdmin(null);
        setSchoolState(null);
        router.replace('/login');
        return;
      }

      const nextAdmin: PublicAdminUser = meData.admin;
      setAdmin(nextAdmin);

      // Load schools to resolve full office details for the signed-in admin
      const schoolsRes = await fetch('/api/schools', { cache: 'no-store' });
      if (schoolsRes.ok) {
        const schoolsData = await schoolsRes.json();
        const list: School[] = Array.isArray(schoolsData.schools) ? schoolsData.schools : [];
        const matched = list.find((item) => item.id === nextAdmin.schoolId) ?? null;
        setSchoolState(matched);
      }

      await refreshPendingClaims();
    } catch {
      setAdmin(null);
      setSchoolState(null);
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [refreshPendingClaims, router]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const meRes = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!active) return;
        if (!meRes.ok) {
          setAdmin(null);
          setSchoolState(null);
          router.replace('/login');
          return;
        }

        const meData = await meRes.json();
        if (!active) return;
        if (meData.providers) {
          setProviders({
            database: String(meData.providers.database ?? 'local'),
            ai: String(meData.providers.ai ?? 'mock'),
          });
        }

        if (!meData.admin) {
          setAdmin(null);
          setSchoolState(null);
          router.replace('/login');
          return;
        }

        const nextAdmin: PublicAdminUser = meData.admin;
        setAdmin(nextAdmin);

        const [schoolsRes, claimsRes] = await Promise.all([
          fetch('/api/schools', { cache: 'no-store' }),
          fetch('/api/claims?status=pending', { cache: 'no-store' }),
        ]);
        if (!active) return;

        if (schoolsRes.ok) {
          const schoolsData = await schoolsRes.json();
          const list: School[] = Array.isArray(schoolsData.schools) ? schoolsData.schools : [];
          const matched = list.find((item) => item.id === nextAdmin.schoolId) ?? null;
          setSchoolState(matched);
        }

        if (claimsRes.ok) {
          const claimsData = await claimsRes.json();
          if (Array.isArray(claimsData.claims)) {
            setPendingClaimsCount(claimsData.claims.length);
          }
        }
      } catch {
        if (!active) return;
        setAdmin(null);
        setSchoolState(null);
        router.replace('/login');
      } finally {
        if (active) setLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [router]);

  const setSchool = useCallback((updated: School) => {
    setSchoolState(updated);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setAdmin(null);
      setSchoolState(null);
      setPendingClaimsCount(0);
      router.replace('/login');
    }
  }, [router]);

  const value = useMemo<AdminContextValue>(
    () => ({
      admin,
      school,
      providers,
      loading,
      pendingClaimsCount,
      refreshAdmin,
      refreshPendingClaims,
      setSchool,
      logout,
    }),
    [
      admin,
      school,
      providers,
      loading,
      pendingClaimsCount,
      refreshAdmin,
      refreshPendingClaims,
      setSchool,
      logout,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return ctx;
}
