import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from "@reduxjs/toolkit";
import { confirmPurchase } from "./purchaseSlice";
import { hydrateGuestSnapshot, syncSession } from "@/redux/slices/authSlice";
const API_URL = process.env.NEXT_PUBLIC_API_URL;
import { RootState } from '../store'
import { sessionHeaders } from "@/utils/sessionAuth";

type ChampionResponse = { id: string }[]

// Thunks
export const getUserChampions = createAsyncThunk<
  ChampionResponse,
  string,
  { rejectValue: string }
>(
  "userChampions/getUserChampions",
  async (token, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_URL}/api/v1/user/champion-collection`, {
        method: "POST",
        headers: sessionHeaders(token),
      });

      if (!response.ok) throw new Error("Failed to fetch Champions");

      const data: ChampionResponse = await response.json();
      return data;
    } catch (error: unknown) {
      return rejectWithValue(String(error));
    }
  },
);

interface UserChampion {
  id: string
}

interface UserChampionsState {
  loading: boolean,
  champions: UserChampion[],
  error: null | string | unknown,
}

// Initial state
const initialState: UserChampionsState = {
  loading: false,
  champions: [],
  error: null,
};

// Slice
const userChampionsSlice = createSlice({
  name: "userChampions",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getUserChampions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getUserChampions.fulfilled, (state, action) => {
        state.loading = false;
        state.champions = action.payload;
      })
      .addCase(getUserChampions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })

      // addChampion
      /*.addCase(addChampion.fulfilled, (state, action) => {
        state.loading = false;
        state.champions.push(action.payload);
      })*/
      .addCase(hydrateGuestSnapshot, (state, action) => {
        state.loading = false;
        state.champions = action.payload.champions;
      })
      .addCase(syncSession.fulfilled, (state, action) => {
        const champions = (action.payload.user as { champions?: { id: string }[] }).champions;
        if (!Array.isArray(champions)) return;
        state.loading = false;
        state.champions = champions;
      })
      .addCase(confirmPurchase.fulfilled, (state, action) => {
        const { newInventoryItem, type } = action.payload;
        if (type === "champion") {
          const updatedChampions = [...state.champions];
          updatedChampions.push(newInventoryItem);
          state.champions = updatedChampions;
        }
      });
  },
});

// Selectors
export const selectUserChampionsState = (state: { userChampions: UserChampionsState}) => state.userChampions;
export const selectUserChampions = (state: { userChampions: UserChampionsState}) => state.userChampions.champions;
export const selectUserChampionsLoading = (state: { userChampions: UserChampionsState}) =>
  state.userChampions.loading;
export const selectUserChampionsError = (state: { userChampions: UserChampionsState}) => state.userChampions.error;

export const selectUserChampionsData = createSelector(
  [selectUserChampions, selectUserChampionsLoading, selectUserChampionsError],
  (champions, loading, error) => ({
    userChampions: champions,
    loading,
    error,
  }),
);

export default userChampionsSlice.reducer;
