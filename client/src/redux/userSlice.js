import { createSlice } from "@reduxjs/toolkit";

export const userSlice = createSlice({
  name: "user",
  initialState: {
    user: null
  },
  reducers: {
    setUser: (state , action) => {
      try {
        console.log("Setting user in Redux store:", action.payload);
        state.user = action.payload;
      } catch (error) {
        console.error("Error setting user in Redux store:", error);
        console.error("User data:", action.payload);
      }
    }
  },
});

export const { setUser , reloadUserData } = userSlice.actions;