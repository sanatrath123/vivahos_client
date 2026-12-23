import type { AxiosResponse } from 'axios'
import { ApiError, requestApi } from '../../api/request'
import {
  guestInvitationResponse, patchWeddingResponse, weddingDetailsResponse, type AdminWedding, type WeddingDetails, type WeddingPatch,
} from './weddingContract'

const path = (id: string) => `/api/v1/weddings/${encodeURIComponent(id)}`

export async function getWedding(id: string, role: WeddingDetails['myRole'], signal: AbortSignal): Promise<WeddingDetails> {
  const { data } = await requestApi((client) => client.get<unknown>(path(id), { signal }), weddingDetailsResponse, 200)
  if (data._id !== id || data.myRole !== role) throw new ApiError(403)
  return data
}

export async function getGuestInvitation(id: string, signal: AbortSignal) {
  const { data } = await requestApi((client) => client.get<unknown>(path(id), { signal }), guestInvitationResponse, 200)
  if (data._id !== id) throw new ApiError(403)
  return data
}

export async function patchWedding(id: string, changes: WeddingPatch, signal: AbortSignal): Promise<AdminWedding> {
  const { data } = await requestApi(
    (client) => client.patch<unknown, AxiosResponse<unknown>, WeddingPatch>(
      path(id), changes, { signal, headers: { 'Content-Type': 'application/json' } },
    ),
    patchWeddingResponse, 200,
  )
  if (data._id !== id) throw new ApiError()
  return data
}
