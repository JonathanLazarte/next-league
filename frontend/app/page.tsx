'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import DashboardLoadingScreen from '@/components/Loading/DashboardLoadingScreen';
import { useI18n } from '@/hooks/useI18n';

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, token, offline } = useAuth();
  const { t } = useI18n();

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (offline || isAuthenticated || token || storedToken) {
      router.replace('/league');
    }
  }, [isAuthenticated, offline, token, router]);

  return <DashboardLoadingScreen label={t("common.loadingWord")} />;
}
