'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useBackendStatus } from '@/hooks/useBackendStatus';
import { useAuth } from '@/hooks/useAuth';
import DashboardLoadingScreen from '@/components/Loading/DashboardLoadingScreen';
import { useI18n } from '@/hooks/useI18n';

export default function HomePage() {
  const router = useRouter();
  const { isOnline } = useBackendStatus(true);
  const { isAuthenticated, token, offline } = useAuth();
  const { t } = useI18n();

  const handleRedirect = useCallback(() => {
    const storedToken = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (offline || isAuthenticated || token || storedToken) {
      router.replace('/league');
    } else {
      router.replace('/login');
    }
  }, [isAuthenticated, offline, token, router]);

  useEffect(() => {
    if (isOnline) {
      handleRedirect();
    }
  }, [isOnline, handleRedirect]);

  return <DashboardLoadingScreen label={t("common.loadingWord")} />;
}
