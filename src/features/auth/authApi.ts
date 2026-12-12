import type { AxiosResponse } from 'axios'
import { requestApi } from '../../api/request'
import {
  googleSignInResponseSchema,
  logoutResponseSchema,
  sessionResponseSchema,
  type GoogleSignInRequest,
  type GoogleSignInResponse,
  type LogoutResponse,
  type SessionResponse,
} from './authContract'

const authPath = '/api/v1/auth'

export function signInWithGoogle(body: GoogleSignInRequest): Promise<GoogleSignInResponse> {
  return requestApi(
    (client) => client.post<unknown, AxiosResponse<unknown>, GoogleSignInRequest>(
      `${authPath}/google`, body, { headers: { 'Content-Type': 'application/json' } },
    ),
    googleSignInResponseSchema,
  )
}

export function getSession(): Promise<SessionResponse> {
  return requestApi((client) => client.get<unknown>(`${authPath}/me`), sessionResponseSchema)
}

export function logout(): Promise<LogoutResponse> {
  return requestApi((client) => client.post<unknown>(`${authPath}/logout`), logoutResponseSchema)
}
