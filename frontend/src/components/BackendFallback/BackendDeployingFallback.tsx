'use client';

import React from 'react';
import { useBackendStatus } from '@/hooks/useBackendStatus';
import { useI18n } from '@/hooks/useI18n';
import DashboardLoadingScreen from '@/components/Loading/DashboardLoadingScreen';

interface BackendDeployingFallbackProps {
  onContinueAsGuest?: () => void;
  customMessage?: string;
  onOnline?: () => void;
}

export default function BackendDeployingFallback({
  customMessage,
  onOnline,
}: BackendDeployingFallbackProps) {
  const { t } = useI18n();
  const { isOnline } = useBackendStatus(true);

  React.useEffect(() => {
    if (isOnline && onOnline) {
      onOnline();
    }
  }, [isOnline, onOnline]);

  return (
    <DashboardLoadingScreen
      label={isOnline ? t("backend.restored") : t("backend.starting")}
      detail={customMessage || t("backend.deploying")}
    />
  );
}
