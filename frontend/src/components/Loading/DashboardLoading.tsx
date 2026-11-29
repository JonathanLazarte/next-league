'use client';

import DashboardLoadingScreen from '@/components/Loading/DashboardLoadingScreen';
import { useI18n } from '@/hooks/useI18n';

interface DashboardLoadingProps {
  customMessage?: string;
}

export default function DashboardLoading({ customMessage }: DashboardLoadingProps) {
  const { t } = useI18n();
  return <DashboardLoadingScreen label={customMessage || t("common.loadingWord")} />;
}
