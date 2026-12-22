import type { AxiosResponse } from 'axios'
import { z } from 'zod'
import { ApiError, requestApi } from '../../api/request'

const id = z.string().regex(/^[a-f\d]{24}$/i)
const coverUrl = z.url({ protocol: /^https$/ }).max(2048)
export const mapsUrl = z.url({ protocol: /^https?$/ }).max(2048)
const status = z.enum(['UPCOMING', 'CANCELED'])
const displayStatus = z.enum(['UPCOMING', 'COMPLETED', 'CANCELED'])
const manager = z.object({ _id: id, name: z.string(), email: z.email() })
const ceremony = z.object({
  _id: id,
  name: z.string(),
  coverImageUrl: coverUrl,
  startTime: z.iso.datetime(),
  endTime: z.iso.datetime(),
  venueName: z.string(),
  googleMapsUrl: mapsUrl,
  assignedManager: manager.nullable(),
  status,
  displayStatus,
  rootFolderId: id,
  canManage: z.boolean(),
})
const success = { success: z.literal(true), message: z.string() }
export const coverResponse = z.object({ ...success, data: z.object({ coverImageUrl: coverUrl }) })
export const ceremonyListResponse = z.object({ ...success, data: z.array(ceremony) })
export const ceremonyWriteResponse = z.object({ ...success, data: ceremony })

export type Ceremony = z.infer<typeof ceremony>
export type CeremonyDisplayStatus = z.infer<typeof displayStatus>
export type CreateCeremony = Pick<Ceremony, 'name' | 'coverImageUrl' | 'startTime' | 'endTime' | 'venueName' | 'googleMapsUrl'> & {
  assignedManagerId?: string | null
}
export type UpdateCeremony = Partial<CreateCeremony & Pick<Ceremony, 'status'>>

const path = (weddingId: string) => `/api/v1/weddings/${encodeURIComponent(weddingId)}/ceremonies`

export async function getCeremonies(weddingId: string, signal: AbortSignal): Promise<Ceremony[]> {
  const { data } = await requestApi((client) => client.get<unknown>(path(weddingId), { signal }), ceremonyListResponse, 200)
  return data
}

export async function uploadCeremonyCover(
  weddingId: string, file: File, signal: AbortSignal, onProgress: (percent: number | undefined) => void,
): Promise<string> {
  const body = new FormData()
  body.append('coverImage', file)
  const { data } = await requestApi(
    (client) => client.post<unknown, AxiosResponse<unknown>, FormData>(`${path(weddingId)}/cover-upload`, body, {
      signal, onUploadProgress: ({ loaded, total }) => onProgress(total ? Math.min(100, Math.round(loaded / total * 100)) : undefined),
    }), coverResponse, 201,
  )
  return data.coverImageUrl
}

export async function createCeremony(weddingId: string, body: CreateCeremony, signal: AbortSignal): Promise<Ceremony> {
  const { data } = await requestApi((client) => client.post<unknown, AxiosResponse<unknown>, CreateCeremony>(
    path(weddingId), body, { signal },
  ), ceremonyWriteResponse, 201)
  return data
}

export async function updateCeremony(
  weddingId: string, ceremonyId: string, body: UpdateCeremony, signal: AbortSignal,
): Promise<Ceremony> {
  const { data } = await requestApi((client) => client.patch<unknown, AxiosResponse<unknown>, UpdateCeremony>(
    `${path(weddingId)}/${encodeURIComponent(ceremonyId)}`, body, { signal },
  ), ceremonyWriteResponse, 200)
  if (data._id !== ceremonyId) throw new ApiError()
  return data
}
