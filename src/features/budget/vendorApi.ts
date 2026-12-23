import { z } from 'zod'
import { indianPhone, isoTime, objectId, readData, weddingApiPath, writeData } from '../../api/planningHttp'

export const categories = ['CATERING', 'DECOR', 'PHOTOGRAPHY', 'MAKEUP', 'VENUE'] as const
const category = z.enum(categories)
const mode = z.enum(['SINGLE', 'INSTALLMENT'])
const paymentStatus = z.enum(['PAID', 'PENDING'])
const stageNumber = z.union([z.literal(1), z.literal(2)])
const money = z.number().nonnegative()
const stage = z.object({
  _id: objectId, stageNumber, stageLabel: z.string(), amount: money, scheduledAt: isoTime,
  status: paymentStatus, paidAt: isoTime.nullable(),
})
const vendor = z.object({
  _id: objectId, name: z.string(), category, phone: indianPhone, agreedPrice: money, paymentModeType: mode,
  totalPaidForVendor: money, totalPendingForVendor: money, paymentStages: z.array(stage).min(1).max(2),
})
const alert = z.object({ masterBudget: money, totalVendorCost: money, isOverBudget: z.boolean(), exceededAmount: money })
const writeResult = z.object({ vendor, budgetAlert: alert })
const deleted = z.object({ deletedVendorId: objectId, budgetAlert: alert })
const summary = alert.extend({
  totalPaid: money, totalPending: money, remainingBudget: z.number(), vendorCount: z.int().nonnegative(),
  upcomingPayments: z.array(z.object({
    vendorId: objectId, vendorName: z.string(), category, phone: indianPhone, stageId: objectId,
    stageLabel: z.string(), amount: money, scheduledAt: isoTime, status: z.literal('PENDING'),
  })),
})
export const vendorSchemas = { vendor, summary, writeResult, deleted }

export type Vendor = z.infer<typeof vendor>
export type VendorCategory = z.infer<typeof category>
export type BudgetAlert = z.infer<typeof alert>
export type PaymentStatus = z.infer<typeof paymentStatus>
export type VendorStage = z.infer<typeof stage>
type StageInput = Pick<VendorStage, 'stageNumber' | 'stageLabel' | 'amount' | 'scheduledAt'> & { _id?: string; status?: PaymentStatus }
export type VendorInput = Pick<Vendor, 'name' | 'category' | 'phone' | 'agreedPrice' | 'paymentModeType'> & { paymentStages: StageInput[] }
export type VendorUpdate = Partial<VendorInput>
const path = (id: string) => `${weddingApiPath(id)}/vendors`
export const getBudget = (id: string, signal: AbortSignal) => readData(`${weddingApiPath(id)}/budget/summary`, summary, signal)
export const getVendors = (id: string, signal: AbortSignal, filter?: VendorCategory) => readData(path(id), z.array(vendor), signal, { category: filter })
export const addVendor = (id: string, signal: AbortSignal, body: VendorInput) => writeData('post', path(id), writeResult, signal, body, 201)
export const editVendor = (id: string, vendorId: string, signal: AbortSignal, body: VendorUpdate) => writeData('patch', `${path(id)}/${encodeURIComponent(vendorId)}`, writeResult, signal, body)
export const deleteVendor = (id: string, vendorId: string, signal: AbortSignal) => writeData('delete', `${path(id)}/${encodeURIComponent(vendorId)}`, deleted, signal)
export const setStage = (id: string, vendorId: string, stageId: string, signal: AbortSignal, status: PaymentStatus) =>
  writeData('patch', `${path(id)}/${encodeURIComponent(vendorId)}/stages/${encodeURIComponent(stageId)}/status`, vendor, signal, { status })
