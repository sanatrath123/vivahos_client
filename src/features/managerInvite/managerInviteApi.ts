import { z } from 'zod'
import { requestApi } from '../../api/request'

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
export const managerToken = z.string().regex(/^[a-f\d]{32}$/)
const success = { success: z.literal(true), message: z.string() }
export const invitePreviewResponse = z.object({
  ...success,
  data: z.object({ weddingId: objectId, title: z.string(), brideName: z.string(), groomName: z.string() }),
})
export const inviteClaimResponse = z.object({
  ...success,
  data: z.object({ weddingId: objectId, role: z.literal('MANAGER'), assignedCeremonyIds: z.array(objectId) }),
})
export type ManagerInvitePreview = z.output<typeof invitePreviewResponse>['data']
export type ManagerInviteClaim = z.output<typeof inviteClaimResponse>['data']

const path = (token: string) => `/api/v1/invites/manager/${encodeURIComponent(token)}`

export async function previewManagerInvite(token: string, signal: AbortSignal): Promise<ManagerInvitePreview> {
  const result = await requestApi((client) => client.get<unknown>(`${path(token)}/preview`, { signal }), invitePreviewResponse, 200)
  return result.data
}

export async function claimManagerInvite(token: string, signal: AbortSignal): Promise<ManagerInviteClaim> {
  const result = await requestApi(
    (client) => client.post<unknown>(`${path(token)}/claim`, undefined, { signal }),
    inviteClaimResponse, 200,
  )
  return result.data
}
