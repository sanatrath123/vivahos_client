import { z } from 'zod'

export const hostSides = ['BRIDE_SIDE', 'GROOM_SIDE', 'JOINT'] as const
export const hostingSideLabels = {
  BRIDE_SIDE: 'Bride’s side',
  GROOM_SIDE: 'Groom’s side',
  JOINT: 'Joint',
} satisfies Record<(typeof hostSides)[number], string>

export const onboardingRequestSchema = z.object({
  brideName: z.string().trim().min(1, 'Enter the bride’s name.').max(80),
  groomName: z.string().trim().min(1, 'Enter the groom’s name.').max(80),
  title: z.string().trim().min(1, 'Enter a wedding title.').max(150),
  primaryDate: z.iso.datetime(),
  masterBudget: z.number().nonnegative(),
  adminPhone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
  hostSide: z.enum(hostSides, { error: 'Choose a hosting side.' }),
})

export const onboardingResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({
    wedding: z.object({
      _id: z.string().min(1),
      brideName: z.string(),
      groomName: z.string(),
      title: z.string(),
      primaryDate: z.iso.datetime(),
      masterBudget: z.number().nonnegative(),
      universalInviteCode: z.string().min(1),
      universalInviteUrl: z.url({ protocol: /^https?$/ }),
      managerInviteToken: z.string().min(1),
      managerInviteUrl: z.url({ protocol: /^https?$/ }),
    }),
  }),
})

export type OnboardingRequest = z.output<typeof onboardingRequestSchema>
export type OnboardingResponse = z.output<typeof onboardingResponseSchema>
