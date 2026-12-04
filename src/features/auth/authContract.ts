import { z } from 'zod'

const id = z.string().min(1)

const membershipSchema = z.object({
  weddingId: id,
  weddingTitle: z.string(),
  role: z.enum(['ADMIN', 'MANAGER', 'GUEST']),
  isPhoneVerified: z.boolean(),
  assignedCeremonyIds: z.array(id),
})

const adminProfileSchema = z.object({
  phone: z.string(),
  hostSide: z.enum(['BRIDE_SIDE', 'GROOM_SIDE', 'JOINT']),
  isOnboarded: z.boolean(),
  subscription: z.object({
    planStatus: z.enum(['FREE_V1', 'PRO_PAID']),
    amountPaid: z.number(),
    paidAt: z.iso.datetime().nullable(),
    transactionId: z.string().nullable(),
  }),
})

const signInUserSchema = z.object({
  _id: id,
  email: z.email(),
  name: z.string(),
  avatarUrl: z.url().nullable(),
  ownedWeddingId: id.nullable(),
  defaultWeddingId: id.nullable(),
  isAdminOnboarded: z.boolean(),
  memberships: z.array(membershipSchema),
})

const sessionUserSchema = signInUserSchema.extend({
  adminProfile: adminProfileSchema.optional(),
}).refine(({ adminProfile, ownedWeddingId }) => !adminProfile || ownedWeddingId !== null)

const success = { success: z.literal(true), message: z.string() }

export const googleSignInResponseSchema = z.object({
  ...success,
  data: z.object({ user: signInUserSchema }),
})

export const sessionResponseSchema = z.object({
  ...success,
  data: z.object({ user: sessionUserSchema }),
})

export const logoutResponseSchema = z.object({ ...success, data: z.null() })

export const authErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
})

export type GoogleSignInRequest = { idToken: string }
export type GoogleSignInResponse = z.infer<typeof googleSignInResponseSchema>
export type SessionResponse = z.infer<typeof sessionResponseSchema>
export type LogoutResponse = z.infer<typeof logoutResponseSchema>
export type AuthUser = z.infer<typeof sessionUserSchema>
export type Membership = z.infer<typeof membershipSchema>
