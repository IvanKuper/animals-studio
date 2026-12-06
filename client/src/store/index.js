import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./auth";

// initialize redux 'the global store'
const store = configureStore({
  reducer: {
    authSlice: authReducer,
  },
});

export default store;
