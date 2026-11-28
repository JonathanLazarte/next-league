"use client";

import { Provider as ReduxProvider } from "react-redux";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import store from "@/redux/store";
import { useRouter, usePathname } from "next/navigation";
import { hydrateGuestSnapshot, logout, syncSession, verifyToken } from "@/redux/slices/authSlice";
import { setLanguage } from "@/redux/slices/settingsSlice";
import { useAppSelector, useAppDispatch } from '@/hooks/hooks'
import { LOCALE_STORAGE_KEY } from "@/hooks/useI18n";
import { apiUnreachable, GUEST_ID, isServerDownMessage, readGuestSnapshot } from "@/data/guestSnapshot";
import { useBackendStatus } from "@/hooks/useBackendStatus";


export const AuthProvider = ({ children }: { children: React.ReactElement}) => {
  const { isAuthenticated, loading, offline } = useAppSelector((state) => state.auth);
  const { isOnline } = useBackendStatus(offline);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const explicitLogout = localStorage.getItem('explicit-logout') === 'true';

      if (isAuthenticated) {
        setIsInitialized(true);
        return;
      }

      const tokenToCheck = token || (!explicitLogout ? GUEST_ID : null);
      if (tokenToCheck) {
        const result = await dispatch(verifyToken(tokenToCheck));
        if (verifyToken.rejected.match(result) && isServerDownMessage(result.payload)) {
          localStorage.removeItem("explicit-logout");
          dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
        }
      } else if (await apiUnreachable()) {
        localStorage.removeItem("explicit-logout");
        dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
      }

      setIsInitialized(true);
    };

    const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (savedLocale === "es" || savedLocale === "en") {
      dispatch(setLanguage(savedLocale));
    }

    initAuth();
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (!offline) return;
    let cancelled = false;
    let running = false;

    const attempt = async () => {
      if (cancelled || running || !isOnline) return;
      running = true;
      const token = localStorage.getItem("token") || GUEST_ID;
      const result = await dispatch(syncSession(token));
      running = false;
      if (cancelled) return;
      if (syncSession.rejected.match(result) && result.payload === "unauthorized") {
        localStorage.removeItem("token");
        dispatch(logout());
      }
    };

    attempt();
    const id = window.setInterval(attempt, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [offline, isOnline, dispatch]);

  useEffect(() => {
    if (!isInitialized || loading) return;

    const isPublicPage = pathname === '/login' || pathname === '/register';

    if (isAuthenticated) {
      if (isPublicPage || pathname === '/') {
        router.push("/league");
      }
    } else {
      if (!isPublicPage) {
        router.push('/login');
      }
    }
  }, [isAuthenticated, loading, isInitialized, pathname, router]);


  return (children)
};

export function Providers({ children }: { children: React.ReactElement }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <ReduxProvider store={store}>
      <AuthProvider><QueryClientProvider client={queryClient}>{children}</QueryClientProvider></AuthProvider>
    </ReduxProvider>
  );
}
