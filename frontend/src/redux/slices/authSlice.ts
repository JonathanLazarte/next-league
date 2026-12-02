import { User, UserCredentials } from "@/types/user";
import { createSlice, createAsyncThunk, createAction, type PayloadAction } from "@reduxjs/toolkit";
import { GUEST_ID, rememberGuestAccount, type GuestSnapshot } from "@/data/guestSnapshot";
import { clearSessionCookie, rememberSessionCookie } from "@/utils/sessionAuth";

// Async thunk para login
export type AuthSession = { user: User; token: string };

export const loginUser = createAsyncThunk<
  AuthSession,
  UserCredentials,
  {
    rejectValue: string;
  }
>(
  "auth/loginUser",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(credentials),
        },
      );

      let data: Record<string, any> = {};
      try {
        data = await response.json();
      } catch {
        data = { error: "El servidor backend se está desplegando o iniciando en Render." };
      }

      if (!response.ok) {
        if ([502, 503, 504].includes(response.status)) {
          return rejectWithValue("El servidor backend se está desplegando o iniciando (cold start de Render). Por favor espera unos momentos.");
        }
        return rejectWithValue(data.error || "Login failed");
      }
      // Guardar token en localStorage
      localStorage.setItem("token", data.token);
      localStorage.removeItem("explicit-logout");
      await rememberSessionCookie(data.token);

      return { user: data.user, token: data.token };
    } catch (error) {
      const errStr = String(error);
      if (errStr.includes("Failed to fetch") || errStr.includes("NetworkError")) {
        return rejectWithValue("El servidor backend se está desplegando o no responde. Por favor espera unos momentos.");
      }
      return rejectWithValue(errStr);
    }
  },
);

export const loginGuest = createAsyncThunk<
  AuthSession,
  void,
  { rejectValue: string }
>(
  "auth/loginGuest",
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/guest`,
        { method: "POST" },
      );
      let data: Record<string, any> = {};
      try {
        data = await response.json();
      } catch {
        data = { error: "El servidor backend se está desplegando o iniciando en Render." };
      }
      if (!response.ok) {
        if ([502, 503, 504].includes(response.status)) {
          return rejectWithValue("El servidor backend se está desplegando o iniciando (cold start de Render). Por favor espera unos momentos.");
        }
        return rejectWithValue(data.error || "Login failed");
      }
      localStorage.setItem("token", data.token);
      localStorage.removeItem("explicit-logout");
      await rememberSessionCookie(data.token);
      return { user: data.user, token: data.token };
    } catch (error) {
      const errStr = String(error);
      if (errStr.includes("Failed to fetch") || errStr.includes("NetworkError")) {
        return rejectWithValue("El servidor backend se está desplegando o no responde. Por favor espera unos momentos.");
      }
      return rejectWithValue(errStr);
    }
  },
);

// Async thunk para registro
export const registerUser = createAsyncThunk<
  AuthSession,
  UserCredentials,
  {
    rejectValue: string;
  }
>(
  "auth/registerUser",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(credentials),
        },
      );

      let data: Record<string, any> = {};
      try {
        data = await response.json();
      } catch {
        data = { error: "El servidor backend se está desplegando o iniciando en Render." };
      }

      if (!response.ok) {
        if ([502, 503, 504].includes(response.status)) {
          return rejectWithValue("El servidor backend se está desplegando o iniciando (cold start de Render). Por favor espera unos momentos.");
        }
        return rejectWithValue(data.error || "Register failed");
      }
      // Guardar token en localStorage
      localStorage.setItem("token", data.token);
      localStorage.removeItem("explicit-logout");
      await rememberSessionCookie(data.token);

      return { user: data.user, token: data.token };
    } catch (error) {
      const errStr = String(error);
      if (errStr.includes("Failed to fetch") || errStr.includes("NetworkError")) {
        return rejectWithValue("El servidor backend se está desplegando o no responde. Por favor espera unos momentos.");
      }
      return rejectWithValue(errStr);
    }
  },
);

export interface Rank {
  name: string;
  level: number;
  points: number;
}

// Async thunk para verificar token
export const verifyToken = createAsyncThunk<
  { token: string; user: User },
  string,
  {
    rejectValue: string;
  }
>(
  "auth/verifyToken",
  async (token, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token: token,
          }),
          signal: AbortSignal.timeout(6000),
        },
      );

      let data: Record<string, any> = {};
      try {
        data = await response.json();
      } catch {
        data = { message: "Servidor desplegándose" };
      }

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("token");
        await clearSessionCookie();
        const message = data.error || data.message;
        return rejectWithValue(message && !/despleg/i.test(message) ? message : "unauthorized");
      }

      if (!response.ok) return rejectWithValue("down");

      rememberGuestAccount(data.user, data.token);
      await rememberSessionCookie(data.token);
      return data as { token: string; user: User };
    } catch (error) {
      // IMPORTANTE: NO borrar token de localStorage si fue fallo de red/despliegue
      return rejectWithValue(String(error));
    }
  },
);

export const syncSession = createAsyncThunk<
  { token: string; user: User },
  string,
  { rejectValue: string }
>(
  "auth/syncSession",
  async (token, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/verify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          signal: AbortSignal.timeout(6000),
        },
      );
      if (response.status === 401 || response.status === 403) {
        await clearSessionCookie();
        return rejectWithValue("unauthorized");
      }
      if (!response.ok) return rejectWithValue("down");
      const data = await response.json();
      rememberGuestAccount(data.user, data.token);
      await rememberSessionCookie(token);
      return data as { token: string; user: User };
    } catch (error) {
      return rejectWithValue(String(error));
    }
  },
);

export const hydrateGuestSnapshot = createAction<GuestSnapshot>("auth/hydrateGuestSnapshot");

interface AuthState {
  isAuthenticated: boolean;
  token: null | string;
  loading: boolean;
  offline: boolean;
  error: null | string | undefined;
  verifyRequestId: string | null;
}

const initialState: AuthState = {
  isAuthenticated: false,
  token: null,
  loading: false,
  offline: false,
  error: null,
  verifyRequestId: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout: (state) => {
      state.isAuthenticated = false;
      state.token = null;
      state.offline = false;
      state.loading = false;
      state.error = null;
      state.verifyRequestId = null;
    },
    clearError: (state) => {
      state.error = null;
    },
    setToken: (state, action) => {
      state.token = action.payload;
      if (action.payload) {
        state.isAuthenticated = true;
      }
    },
    setGuestAuth: (state) => {
      state.isAuthenticated = true;
      state.token = "guest-token";
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginGuest.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.offline = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(loginGuest.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.offline = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action: PayloadAction<string | undefined>) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginGuest.rejected, (state, action: PayloadAction<string | undefined>) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action: PayloadAction<string | undefined>) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Verify token
      .addCase(verifyToken.pending, (state, action) => {
        state.verifyRequestId = action.meta.requestId;
        if (state.offline) return;
        state.loading = true;
      })
      .addCase(verifyToken.fulfilled, (state, action) => {
        if (state.verifyRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.isAuthenticated = true;
        state.offline = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(verifyToken.rejected, (state, action) => {
        if (state.verifyRequestId !== action.meta.requestId) return;
        if (state.offline) return;
        state.loading = false;
        state.isAuthenticated = false;
        state.token = null;
        state.error = action.payload;
      })
      .addCase(syncSession.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.offline = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(hydrateGuestSnapshot, (state, action) => {
        state.isAuthenticated = true;
        state.offline = true;
        state.loading = false;
        state.token = action.payload.user.id || GUEST_ID;
        state.error = null;
      });
  },
});

export const { logout, clearError, setToken, setGuestAuth } = authSlice.actions;
export default authSlice.reducer;
