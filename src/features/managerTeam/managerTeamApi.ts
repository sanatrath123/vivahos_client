import { z } from 'zod'
import { ApiError, requestApi } from '../../api/request'

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const invite = z.object({
  managerInviteToken: z.string().regex(/^[a-f\d]{32}$/),
  managerInviteUrl: z.url({ protocol: /^https?$/ }),
})
const manager = z.object({
  _id: objectId,
  name: z.string(),
  email: z.email(),
  avatarUrl: z.url({ protocol: /^https?$/ }).nullable(),
  assignedCeremonies: z.array(z.object({ _id: objectId, name: z.string() })),
})
const success = { success: z.literal(true), message: z.string() }
export const managerListResponse = z.object({ ...success, data: invite.extend({ managers: z.array(manager) }) })
export const resetInviteResponse = z.object({ ...success, data: invite })
export const removeManagerResponse = z.object({ ...success, data: z.object({ removedManagerId: objectId }) })
export type ManagerTeam = z.output<typeof managerListResponse>['data']
export type Manager = z.output<typeof manager>
export type ManagerInvite = z.output<typeof invite>
export type RemovedManager = z.output<typeof removeManagerResponse>['data']

const path = (id: string) => `/api/v1/weddings/${encodeURIComponent(id)}/managers`

export async function getManagers(id: string, signal: AbortSignal): Promise<ManagerTeam> {
  const { data } = await requestApi((client) => client.get<unknown>(path(id), { signal }), managerListResponse, 200)
  return data
}

export async function resetManagerInvite(id: string, signal: AbortSignal): Promise<ManagerInvite> {
  const { data } = await requestApi(
    (client) => client.post<unknown>(`${path(id)}/reset-invite`, undefined, { signal }),
    resetInviteResponse, 200,
  )
  return data
}

export async function removeManager(id: string, managerId: string, signal: AbortSignal): Promise<RemovedManager> {
  const { data } = await requestApi(
    (client) => client.delete<unknown>(`${path(id)}/${encodeURIComponent(managerId)}`, { signal }),
    removeManagerResponse, 200,
  )
  if (data.removedManagerId !== managerId) throw new ApiError()
  return data
}
