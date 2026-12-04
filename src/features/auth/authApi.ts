import { isAxiosError, type AxiosInstance, type AxiosResponse } from 'axios'
import type { ZodType } from 'zod'
import { apiClient } from '../../api/client'
import {
  authErrorSchema,
  googleSignInResponseSchema,
  logoutResponseSchema,
  sessionResponseSchema,
  type GoogleSignInRequest,
  type GoogleSignInResponse,
  type LogoutResponse,
  type SessionResponse,
} from './authContract'

export class AuthApiError extends Error {
  constructor(readonly status?: number, readonly code?: string) {
    super('Authentication request failed')
  }
}

async function authRequest<T>(
  send: (client: AxiosInstance) => Promise<AxiosResponse<unknown>>,
  schema: ZodType<T>,
): Promise<T> {
  if (!apiClient) throw new AuthApiError()

  let response: AxiosResponse<unknown>
  try {
    response = await send(apiClient)
  } catch (error) {
    if (isAxiosError<unknown>(error)) {
      const envelope = authErrorSchema.safeParse(error.response?.data)
      throw new AuthApiError(error.response?.status, envelope.data?.error.code)
    }
    throw new AuthApiError()
  }

  const parsed = schema.safeParse(response.data)
  if (!parsed.success) throw new AuthApiError()
  return parsed.data
}

const authPath = '/api/v1/auth'

export function signInWithGoogle(body: GoogleSignInRequest): Promise<GoogleSignInResponse> {
  return authRequest(
    (client) => client.post<unknown, AxiosResponse<unknown>, GoogleSignInRequest>(
      `${authPath}/google`, body, { headers: { 'Content-Type': 'application/json' } },
    ),
    googleSignInResponseSchema,
  )
}

export function getSession(): Promise<SessionResponse> {
  return authRequest((client) => client.get<unknown>(`${authPath}/me`), sessionResponseSchema)
}

export function logout(): Promise<LogoutResponse> {
  return authRequest((client) => client.post<unknown>(`${authPath}/logout`), logoutResponseSchema)
}
