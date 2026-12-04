import { configureStore } from '@reduxjs/toolkit'
import { sessionReducer } from '../features/auth/sessionSlice'

export const store = configureStore({
  reducer: { session: sessionReducer },
  devTools: false,
})

export type RootState = ReturnType<typeof store.getState>
