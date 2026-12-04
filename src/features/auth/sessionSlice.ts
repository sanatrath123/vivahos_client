import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthUser } from './authContract'

export type SessionState =
  | { status: 'checking' | 'signing-in' }
  | { status: 'anonymous'; message?: string; showOneTap?: boolean }
  | { status: 'unavailable'; message: string }
  | { status: 'authenticated'; user: AuthUser; pendingLogout: boolean; message?: string }

const session = createSlice({
  name: 'session',
  initialState: (): SessionState => ({ status: 'checking' }),
  reducers: {
    sessionChanged: (_state, action: PayloadAction<SessionState>) => action.payload,
  },
})

export const { sessionChanged } = session.actions
export const sessionReducer = session.reducer
