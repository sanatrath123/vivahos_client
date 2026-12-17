import { z } from 'zod'

const indiaDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })
const indiaDateParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric' })
const amountPattern = /^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/
const budgetMessage = 'Enter a valid budget of ₹0 or more.'
const inr = new Intl.NumberFormat('en-IN')
const preciseInr = new Intl.NumberFormat('en-IN', { maximumSignificantDigits: 21 })

// A selected wedding date represents midnight IST, regardless of the browser time zone.
export const weddingDateInput = z.iso.date({ error: 'Choose a valid wedding date.' })
  .transform((value) => new Date(`${value}T00:00:00+05:30`).toISOString())
  .pipe(z.iso.datetime({ error: 'Choose a valid wedding date.' }))

export function displayWeddingDate(utc: string) {
  return indiaDate.format(new Date(utc))
}

export function weddingDatePickerValue(utc: string) {
  const parts = indiaDateParts.formatToParts(new Date(utc))
  const part = (name: 'year' | 'month' | 'day') => parts.find(({ type }) => type === name)?.value ?? ''
  return `${part('year').padStart(4, '0')}-${part('month')}-${part('day')}`
}

export const budgetInput = z.string().trim().regex(amountPattern, budgetMessage)
  .transform((value) => Number(value.replaceAll(',', '')))
  .pipe(z.number({ error: budgetMessage }).nonnegative(budgetMessage))

export function formatBudgetInput(value: string) {
  if (!budgetInput.safeParse(value).success) return value
  const [whole, fraction] = value.trim().replaceAll(',', '').split('.')
  const grouped = inr.format(BigInt(whole))
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

export function displayBudget(amount: number) {
  return preciseInr.format(amount)
}
