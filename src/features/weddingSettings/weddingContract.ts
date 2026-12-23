import { z } from 'zod'
import { budgetInput, weddingDateInput } from '../../utils/weddingFields'

const editableFields = z.object({
  title: z.string().trim().min(1, 'Enter a wedding title.').max(150),
  brideName: z.string().trim().min(1, 'Enter the bride’s name.').max(80),
  groomName: z.string().trim().min(1, 'Enter the groom’s name.').max(80),
  primaryDate: z.iso.datetime(),
  masterBudget: z.number().nonnegative(),
})

export const settingsFormSchema = editableFields.extend({ primaryDate: weddingDateInput, masterBudget: budgetInput })
export const settingsField = editableFields.keyof()
export const weddingPatchSchema = editableFields.partial().refine((values) => Object.values(values).some((value) => value !== undefined))
export type WeddingPatch = z.output<typeof weddingPatchSchema>
export type SettingsInput = z.input<typeof settingsFormSchema>
export type SettingsOutput = z.output<typeof settingsFormSchema>

const httpUrl = z.url({ protocol: /^https?$/ })
const commonWedding = editableFields.omit({ masterBudget: true }).extend({
  _id: z.string().regex(/^[a-f\d]{24}$/i),
  universalInviteCode: z.string().min(1),
  universalInviteUrl: httpUrl,
  youtubeLiveUrl: httpUrl.nullable(),
  youtubeEmbedUrl: httpUrl.nullable(),
})

const adminWedding = commonWedding.extend({
  myRole: z.literal('ADMIN'),
  masterBudget: editableFields.shape.masterBudget,
  managerInviteToken: z.string().min(1),
  managerInviteUrl: httpUrl,
  totalStorageUsedBytes: z.number().nonnegative(),
})
const memberWedding = commonWedding.extend({
  myRole: z.enum(['MANAGER', 'GUEST']),
  masterBudget: z.never().optional(),
  managerInviteToken: z.never().optional(),
  managerInviteUrl: z.never().optional(),
  totalStorageUsedBytes: z.never().optional(),
})
const success = { success: z.literal(true), message: z.string() }
export const weddingDetailsResponse = z.object({
  ...success,
  data: z.discriminatedUnion('myRole', [adminWedding, memberWedding]),
})
export const guestInvitationResponse = z.object({
  ...success,
  data: adminWedding.pick({ _id: true, myRole: true, title: true, universalInviteUrl: true })
    .extend({ universalInviteUrl: httpUrl.nullish().catch(undefined) }),
})
export const patchWeddingResponse = z.object({ ...success, data: adminWedding })
export type WeddingDetails = z.output<typeof weddingDetailsResponse>['data']
export type AdminWedding = z.output<typeof adminWedding>
