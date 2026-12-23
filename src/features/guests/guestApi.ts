import { z } from 'zod'
import { indianPhone, isoTime, objectId, readData, success, weddingApiPath, writeData } from '../../api/planningHttp'
import { requestApi } from '../../api/request'

export const rsvpStatuses = ['ATTENDING', 'PENDING', 'DECLINED'] as const
const rsvpStatus = z.enum(rsvpStatuses)
const count = z.int().nonnegative()
const rsvpState = z.object({ rsvpStatus, headcount: count, isRsvpLocked: z.boolean(), rsvpSubmittedAt: isoTime.nullable() })
const locked = rsvpState.extend({ rsvpStatus: z.enum(['ATTENDING', 'DECLINED']), isRsvpLocked: z.literal(true), rsvpSubmittedAt: isoTime })
const guest = rsvpState.extend({
  _id: objectId, name: z.string(), phone: indianPhone, email: z.email().nullable(), addedVia: z.enum(['CSV_IMPORT', 'MANUAL']), isVerified: z.boolean(),
})
const guestPage = z.object({
  ...success, data: z.array(guest), meta: z.object({ page: z.int().positive(), limit: z.literal(30), total: count, totalPages: count }),
})
const summary = z.object({
  totalInvitedFamilies: count, verifiedCount: count, attendingFamilies: count, declinedFamilies: count, pendingFamilies: count, totalConfirmedHeadcount: count,
})
const importResult = z.object({ totalReceived: count, insertedCount: count, skippedDuplicatesOrInvalid: count })
const removed = z.object({ deletedGuestId: objectId })
const preview = z.object({ weddingId: objectId, title: z.string(), brideName: z.string(), groomName: z.string(), primaryDate: isoTime })
const claim = z.object({
  weddingId: objectId, guestId: objectId, guestName: z.string(), role: z.literal('GUEST'), isPhoneVerified: z.literal(true), rsvpStatus, isRsvpLocked: z.boolean(),
})
const ownRsvp = rsvpState.extend({ guestId: objectId, name: z.string() })
export const guestSchemas = { guestPage, guest, summary, importResult, removed, preview, claim, ownRsvp, locked }

export const guestInput = z.object({ name: z.string().trim().min(1, 'Enter the household name.').max(120), phone: indianPhone })
export const inviteCode = z.string().max(250).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
export const normalizePhone = (value: string) => value.trim().replace(/[\s()-]/g, '').replace(/^\+91/, '')
export type Guest = z.infer<typeof guest>
export type GuestInput = z.infer<typeof guestInput>
export type RsvpStatus = z.infer<typeof rsvpStatus>
export type RsvpInput = { rsvpStatus: 'ATTENDING'; headcount: number } | { rsvpStatus: 'DECLINED'; headcount: 0 }
export type Rsvp = z.infer<typeof ownRsvp>
export type GuestInvitePreview = z.infer<typeof preview>
type ListQuery = { page: number; search?: string; rsvpStatus?: RsvpStatus }
const path = (id: string) => `${weddingApiPath(id)}/guests`
const invitePath = (code: string) => `/api/v1/invites/guest/${encodeURIComponent(code)}`
export const getGuestList = (id: string, signal: AbortSignal, params: ListQuery) => requestApi(
  (api) => api.get<unknown>(path(id), { signal, params }), guestPage, 200,
)
export const getGuestSummary = (id: string, signal: AbortSignal) => readData(`${path(id)}/summary`, summary, signal)
export const importGuests = (id: string, signal: AbortSignal, guests: GuestInput[]) =>
  writeData('post', `${path(id)}/import`, importResult, signal, { guests })
export const addGuest = (id: string, signal: AbortSignal, body: GuestInput) => writeData('post', path(id), guest, signal, body, 201)
export const deleteGuest = (id: string, signal: AbortSignal, guestId: string) =>
  writeData('delete', `${path(id)}/${encodeURIComponent(guestId)}`, removed, signal)
export const getGuestPreview = (code: string, signal: AbortSignal) => readData(`${invitePath(code)}/preview`, preview, signal)
export const claimGuestPhone = (code: string, signal: AbortSignal, phone: string) =>
  writeData('post', `${invitePath(code)}/verify-phone`, claim, signal, { phone })
export const getOwnRsvp = (id: string, signal: AbortSignal) => readData(`${path(id)}/me/rsvp`, ownRsvp, signal)
export const submitOwnRsvp = (id: string, signal: AbortSignal, body: RsvpInput) =>
  writeData('post', `${path(id)}/me/rsvp`, locked, signal, body)
