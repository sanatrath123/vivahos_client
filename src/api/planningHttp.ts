import type { AxiosResponse } from 'axios'
import { z } from 'zod'
import { requestApi } from './request'

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i)
export const indianPhone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.')
export const isoTime = z.iso.datetime()
export const success = { success: z.literal(true), message: z.string() }

export const weddingApiPath = (weddingId: string) => `/api/v1/weddings/${encodeURIComponent(weddingId)}`

export async function readData<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal, params?: object) {
  const { data } = await requestApi((api) => api.get<unknown>(path, { signal, params }), z.object({ ...success, data: schema }), 200)
  return data
}

export async function writeData<T, B>(
  method: 'post' | 'patch' | 'delete', path: string, schema: z.ZodType<T>, signal: AbortSignal, body?: B, status = 200,
) {
  const { data } = await requestApi(
    (api) => api.request<unknown, AxiosResponse<unknown>, B>({ method, url: path, data: body, signal }),
    z.object({ ...success, data: schema }), status,
  )
  return data
}
