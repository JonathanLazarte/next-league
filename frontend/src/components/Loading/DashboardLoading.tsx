'use client';

import { useBackendStatus } from '@/hooks/useBackendStatus';
import DashboardLoadingScreen from '@/components/Loading/DashboardLoadingScreen';
import BackendDeployingFallback from '@/components/BackendFallback/BackendDeployingFallback';
import { useAppDispatch } from '@/hooks/hooks';
import { setUser } from '@/redux/slices/userSlice';
import { setGuestAuth } from '@/redux/slices/authSlice';
import { useI18n } from '@/hooks/useI18n';

interface DashboardLoadingProps {
  customMessage?: string;
}

export default function DashboardLoading({ customMessage }: DashboardLoadingProps) {
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const { isDeploying } = useBackendStatus(true);

  const handleContinueAsGuest = () => {
    dispatch(setGuestAuth());
    dispatch(
      setUser({
        userName: 'Invitado',
        id: 'guest-offline',
        alias: 'Invitado',
        tag: 'LAS',
        title: 'Invocador',
        level: 30,
        EXP: 1200,
        BE: 25000,
        RP: 5000,
        rank: {
          name: 'Gold',
          level: 1,
          points: 75,
        },
        profile_icon: '6668',
        profile_background: 'Shen_49',
        loading: false,
        token: 'guest-token',
      })
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', 'guest-token');
    }
  };

  if (isDeploying) {
    return (
      <BackendDeployingFallback
        customMessage={customMessage}
        onContinueAsGuest={handleContinueAsGuest}
      />
    );
  }

  return <DashboardLoadingScreen label={t("common.loadingWord")} />;
}
