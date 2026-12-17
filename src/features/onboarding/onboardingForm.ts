import { z } from 'zod'
import { budgetInput, weddingDateInput } from '../../utils/weddingFields'
import { onboardingRequestSchema } from './onboardingContract'

export const onboardingFormSchema = onboardingRequestSchema.extend({
  primaryDate: weddingDateInput,
  masterBudget: budgetInput,
  adminPhone: z.string()
    .transform((value) => value.trim().replace(/^\+91/, '').replace(/[\s-]/g, ''))
    .pipe(onboardingRequestSchema.shape.adminPhone),
})

export type OnboardingFormValues = z.input<typeof onboardingFormSchema>
export const onboardingFormField = onboardingFormSchema.keyof()
