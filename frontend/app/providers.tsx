"use client";

import { Provider as ReduxProvider } from "react-redux";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import store from "@/redux/store";
import { useRouter, usePathname } from "next/navigation";
import { hydrateGuestSnapshot, logout, syncSession, verifyToken } from "@/redux/slices/authSlice";
import { setLanguage } from "@/redux/slices/settingsSlice";
import { useAppSelector, useAppDispatch } from '@/hooks/hooks'
import { LOCALE_STORAGE_KEY } from "@/hooks/useI18n";
import { apiUnreachable, isServerDownMessage, readGuestSnapshot } from "@/data/guestSnapshot";
import { clearSessionCookie } from "@/utils/sessionAuth";
import { useBackendStatus } from "@/hooks/useBackendStatus";


export const AuthProvider = ({ children }: { children: React.ReactElement}) => {
  const { isAuthenticated, loading, offline } = useAppSelector((state) => state.auth);
  const { isOnline } = useBackendStatus(offline);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const [isInitialized, setIsInitialized] = useState(false);
  const initAttempt = useRef(0);

  useEffect(() => {
    const attempt = ++initAttempt.current;
    let cancelled = false;

    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const explicitLogout = localStorage.getItem('explicit-logout') === 'true';

      if (token) {
        const result = await dispatch(verifyToken(token));
        if (cancelled || initAttempt.current !== attempt) return;
        if (verifyToken.rejected.match(result) && isServerDownMessage(result.payload)) {
          dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
        }
      } else {
        clearSessionCookie();
      }
      if (!token && !explicitLogout && await apiUnreachable()) {
        if (cancelled || initAttempt.current !== attempt) return;
        dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
      }

      if (!cancelled && initAttempt.current === attempt) setIsInitialized(true);
    };

    const savedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (savedLocale === "es" || savedLocale === "en") {
      dispatch(setLanguage(savedLocale));
    }

    initAuth();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    if (!offline) return;
    let cancelled = false;
    let running = false;
    let stopped = false;

    const attempt = async () => {
      if (cancelled || running || stopped || !isOnline) return;
      running = true;
      const storedToken = localStorage.getItem("token");
      if (!storedToken) return;
      const result = await dispatch(syncSession(storedToken));
      running = false;
      if (cancelled) return;
      if (!syncSession.rejected.match(result) || result.payload !== "unauthorized") return;

      localStorage.removeItem("token");
      dispatch(logout());
      stopped = true;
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

    if (offline || isAuthenticated) {
      if (isPublicPage || pathname === '/') {
        router.push("/league");
      }
    } else if (!isPublicPage) {
      router.push('/login');
    }
  }, [isAuthenticated, offline, loading, isInitialized, pathname, router]);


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
