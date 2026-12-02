"use client";

import { useRouter } from "@/hooks/useRouter";
import { useAppDispatch, useAppSelector } from "./hooks";
import { logout, clearError, loginGuest, loginUser, registerUser } from "@/redux/slices/authSlice";
import { useCallback } from "react";
import { UserCredentials } from "@/types/user";
import { clearSessionCookie } from "@/utils/sessionAuth";

export function useAuth() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, token, loading, error, offline } = useAppSelector(
    (state) => state.auth,
  );

  const handleLogin = useCallback(((payload: UserCredentials) => dispatch(loginUser(payload))), [dispatch])
  const handleGuest = useCallback((() => dispatch(loginGuest())), [dispatch])
  const handleRegister = useCallback(((payload: UserCredentials) => dispatch(registerUser(payload))), [dispatch])
  const handleLogout = () => {
    const token = localStorage.getItem("token");
    localStorage.removeItem("token");
    clearSessionCookie();
    if (token) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    dispatch(logout());
    router.push("/login");
  };

  const clearAuthError = () => {
    dispatch(clearError());
  };

  return {
    isAuthenticated,
    token,
    loading,
    error,
    offline,
    logout: handleLogout,
    clearError: clearAuthError,
    login: handleLogin,
    loginAsGuest: handleGuest,
    register: handleRegister
  };
}
