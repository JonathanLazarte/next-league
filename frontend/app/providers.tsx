"use client";

import { Provider as ReduxProvider } from "react-redux";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import store from "@/redux/store";
import { useRouter, usePathname } from "next/navigation";
import { hydrateGuestSnapshot, verifyToken } from "@/redux/slices/authSlice";
import { setLanguage } from "@/redux/slices/settingsSlice";
import { useAppSelector, useAppDispatch } from '@/hooks/hooks'
import { LOCALE_STORAGE_KEY } from "@/hooks/useI18n";
import { apiUnreachable, isServerDownMessage, readGuestSnapshot } from "@/data/guestSnapshot";
import { resumeOfflineSession, uniqueTokens } from "@/data/resumeSession";
import { clearSessionCookie, readSessionCookie } from "@/utils/sessionAuth";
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
      const explicitLogout = localStorage.getItem('explicit-logout') === 'true';
      if (explicitLogout) {
        localStorage.removeItem('token');
        await clearSessionCookie();
      }

      const stored = explicitLogout ? null : localStorage.getItem('token');
      const token = stored || (explicitLogout ? null : await readSessionCookie());
      if (cancelled || initAttempt.current !== attempt) return;
      if (token && token !== stored) localStorage.setItem('token', token);

      if (token) {
        const result = await dispatch(verifyToken(token));
        if (cancelled || initAttempt.current !== attempt) return;
        if (verifyToken.rejected.match(result) && isServerDownMessage(result.payload)) {
          dispatch(hydrateGuestSnapshot(readGuestSnapshot()));
        }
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

    const attempt = async () => {
      if (cancelled || running || !isOnline) return;
      running = true;
      try {
        const cached = localStorage.getItem("token");
        const cookieToken = await readSessionCookie();
        if (cancelled) return;
        await resumeOfflineSession(dispatch, uniqueTokens(cached, cookieToken));
      } finally {
        running = false;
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
