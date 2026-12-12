import { z } from 'zod'
import { onboardingRequestSchema } from './onboardingContract'

const amountPattern = /^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 20 })
const budgetMessage = 'Enter a valid budget of ₹0 or more.'

export const budgetInput = z.string()
  .trim()
  .regex(amountPattern, budgetMessage)
  .transform((value) => Number(value.replaceAll(',', '')))
  .pipe(z.number({ error: budgetMessage }).nonnegative(budgetMessage))

export const onboardingFormSchema = onboardingRequestSchema.extend({
  // The date picker represents midnight in India. The explicit offset makes conversion browser-zone independent.
  primaryDate: z.iso.date({ error: 'Choose a valid wedding date.' })
    .transform((value) => new Date(`${value}T00:00:00+05:30`).toISOString()),
  masterBudget: budgetInput,
  adminPhone: z.string()
    .transform((value) => value.trim().replace(/^\+91/, '').replace(/[\s-]/g, ''))
    .pipe(onboardingRequestSchema.shape.adminPhone),
})

export type OnboardingFormValues = z.input<typeof onboardingFormSchema>
export const onboardingFormField = onboardingFormSchema.keyof()

export function formatBudgetInput(value: string) {
  const amount = budgetInput.safeParse(value)
  if (!amount.success) return value
  // Preserve the typed decimal digits so formatting never changes the number the host will submit.
  const [whole, fraction] = value.trim().replaceAll(',', '').split('.')
  const grouped = inr.format(BigInt(whole))
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}
