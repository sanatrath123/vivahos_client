import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { indianPhone } from '../../api/planningHttp'
import { istInput, istToUtc, utcToIstInput } from '../ceremonies/ceremonySchedule'
import { alertClass, amber, green, pill, primary, tag } from '../planning/PlanningWorkspace'
import { categories, type Vendor, type VendorInput, type VendorUpdate } from './vendorApi'

export const categoryLabel = { CATERING: 'Catering', DECOR: 'Decor', PHOTOGRAPHY: 'Photography', MAKEUP: 'Makeup', VENUE: 'Venue' }
const amount = z.string().trim().regex(/^\d+(?:\.\d{1,2})?$/, 'Enter rupees with up to two decimal places.')
  .refine((value) => Number(value) > 0 && Number(value) <= Number.MAX_SAFE_INTEGER / 100, 'Enter a valid amount greater than ₹0.')
const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter a vendor name.').max(120),
  category: z.enum(categories), phone: indianPhone, agreedPrice: amount,
  paymentModeType: z.enum(['SINGLE', 'INSTALLMENT']),
  stage1Amount: amount, stage1Label: z.string().trim().min(1, 'Enter a stage label.'), stage1Time: istInput,
  stage2Amount: z.string(), stage2Label: z.string(), stage2Time: z.string(),
}).superRefine((value, ctx) => {
  if (value.paymentModeType === 'INSTALLMENT') {
    if (!amount.safeParse(value.stage2Amount).success) ctx.addIssue({ code: 'custom', path: ['stage2Amount'], message: 'Enter a valid amount.' })
    if (!value.stage2Label.trim()) ctx.addIssue({ code: 'custom', path: ['stage2Label'], message: 'Enter a stage label.' })
    if (!istInput.safeParse(value.stage2Time).success) ctx.addIssue({ code: 'custom', path: ['stage2Time'], message: 'Choose a valid date and time.' })
  }
  const paise = (amount: string) => Math.round(Number(amount) * 100)
  if (paise(value.stage1Amount) + (value.paymentModeType === 'INSTALLMENT' ? paise(value.stage2Amount) : 0) !== paise(value.agreedPrice)) {
    ctx.addIssue({ code: 'custom', path: ['agreedPrice'], message: 'Payment stages must equal the agreed price.' })
  }
})
type FormValues = z.infer<typeof formSchema>
type StageData = { amount: string; label: string; time: string }
const stageFields = [
  { amount: 'stage1Amount', label: 'stage1Label', time: 'stage1Time' },
  { amount: 'stage2Amount', label: 'stage2Label', time: 'stage2Time' },
] as const

function paymentStages(value: FormValues, vendor?: Vendor): VendorInput['paymentStages'] {
  const data: StageData[] = [{ amount: value.stage1Amount, label: value.stage1Label, time: value.stage1Time }]
  if (value.paymentModeType === 'INSTALLMENT') data.push({ amount: value.stage2Amount, label: value.stage2Label.trim(), time: value.stage2Time })
  return data.map(({ amount, label, time }, i) => {
    const prior = vendor?.paymentStages[i]
    return {
      ...(prior && { _id: prior._id }), stageNumber: i === 0 ? 1 : 2, stageLabel: label, amount: Number(amount),
      scheduledAt: prior && utcToIstInput(prior.scheduledAt) === time ? prior.scheduledAt : istToUtc(time),
    }
  })
}

export function vendorPatch(input: VendorInput, existing: Vendor): VendorUpdate {
  const patch: VendorUpdate = {}
  if (input.name !== existing.name) patch.name = input.name
  if (input.category !== existing.category) patch.category = input.category
  if (input.phone !== existing.phone) patch.phone = input.phone
  if (input.agreedPrice !== existing.agreedPrice) patch.agreedPrice = input.agreedPrice
  if (input.paymentModeType !== existing.paymentModeType) patch.paymentModeType = input.paymentModeType
  if (input.paymentStages.length !== existing.paymentStages.length || input.paymentStages.some((stage, i) => {
    const previous = existing.paymentStages[i]
    return stage.amount !== previous.amount || stage.stageLabel !== previous.stageLabel || stage.scheduledAt !== previous.scheduledAt
  })) patch.paymentStages = input.paymentStages
  return patch
}

export function VendorForm({ vendor, busy, error, onClose, onSave, onDelete }: {
  vendor?: Vendor; busy: boolean; error: string; onClose: () => void; onSave: (values: VendorInput) => void; onDelete?: () => void
}) {
  const [first, second] = vendor?.paymentStages ?? []
  const { register, control, handleSubmit, formState: { errors }, setValue, getValues } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: vendor?.name ?? '', category: vendor?.category ?? 'CATERING', phone: vendor?.phone ?? '',
      agreedPrice: vendor ? String(vendor.agreedPrice) : '', paymentModeType: vendor?.paymentModeType ?? 'SINGLE',
      stage1Amount: first ? String(first.amount) : '', stage1Time: first ? utcToIstInput(first.scheduledAt) : '',
      stage1Label: first?.stageLabel ?? 'Full Payment', stage2Label: second?.stageLabel ?? 'Final Payment',
      stage2Amount: second ? String(second.amount) : '', stage2Time: second ? utcToIstInput(second.scheduledAt) : '',
    },
  })
  const plan = useWatch({ control, name: 'paymentModeType' })
  function field(key: keyof FormValues, title: string, type = 'text', inputMode?: 'tel' | 'decimal') {
    return (
      <label className="min-w-0 space-y-1.5 text-sm font-medium">
        <span>{title}</span>
        <input {...register(key)} className="onboarding-input" type={type} inputMode={inputMode} aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? `vendor-error-${key}` : undefined} required />
        {errors[key] && <span id={`vendor-error-${key}`} className="block text-xs text-danger-text">{errors[key]?.message}</span>}
      </label>
    )
  }
  function changePlan(next: FormValues['paymentModeType']) {
    if (['Full Payment', 'Advance Payment'].includes(getValues('stage1Label'))) {
      setValue('stage1Label', next === 'SINGLE' ? 'Full Payment' : 'Advance Payment')
    }
    setValue('paymentModeType', next)
  }
  return (
    <form noValidate onSubmit={handleSubmit((value) => onSave({
      name: value.name, category: value.category, phone: value.phone, agreedPrice: Number(value.agreedPrice),
      paymentModeType: value.paymentModeType, paymentStages: paymentStages(value, vendor),
    }))} className="space-y-4 p-5">
      <fieldset disabled={busy} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {field('name', 'Vendor name')}
          <label className="space-y-1.5 text-sm font-medium">Category
            <select className="onboarding-input" {...register('category')}>{categories.map((value) => <option key={value} value={value}>{categoryLabel[value]}</option>)}</select>
          </label>
          {field('phone', '10-digit phone (+91)', 'tel', 'tel')}
          {field('agreedPrice', 'Agreed price (INR)', 'text', 'decimal')}
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Payment plan</legend>
          <div className="flex gap-2 rounded-full border border-hairline bg-white p-1">
            {(['SINGLE', 'INSTALLMENT'] as const).map((mode) => (
              <button className={`flex-1 rounded-full px-3 py-2 text-sm font-medium ${plan === mode ? 'bg-sidebar-black text-white' : 'text-ink-secondary'}`}
                key={mode} type="button" aria-pressed={plan === mode} onClick={() => changePlan(mode)}>{mode === 'SINGLE' ? 'Single payment' : '2 installments'}</button>
            ))}
          </div>
        </fieldset>
        {stageFields.slice(0, plan === 'SINGLE' ? 1 : 2).map((stage, i) => {
          const status = vendor?.paymentStages[i]?.status ?? 'PENDING'
          return (
            <section key={stage.label} className="space-y-3 rounded-xl border border-hairline bg-white p-3.5">
              <div className="flex justify-between gap-2">
                <h3 className="font-display text-sm font-bold">Stage {i + 1}</h3>
                <span className={`${tag} ${status === 'PAID' ? green : amber}`}>{status === 'PAID' ? 'Paid' : 'Pending'}</span>
              </div>
              {field(stage.label, `Stage ${i + 1} label`)}
              <div className="grid gap-3 sm:grid-cols-2">
                {field(stage.amount, `Stage ${i + 1} amount (INR)`, 'text', 'decimal')}
                {field(stage.time, `Stage ${i + 1} scheduled time (IST)`, 'datetime-local')}
              </div>
            </section>
          )
        })}
        {plan === 'SINGLE' && second?.status === 'PAID' && <p className={alertClass}>Saving a single payment removes the second paid stage from the ledger.</p>}
      </fieldset>
      {error && <p className={alertClass} role="alert">{error}</p>}
      <footer className="flex flex-wrap gap-2 border-t border-hairline pt-4">
        {onDelete && <button type="button" disabled={busy} className={`${pill} text-danger-text`} onClick={onDelete}>Delete Vendor</button>}
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" disabled={busy} className={pill} onClick={onClose}>Cancel</button>
          <button type="submit" disabled={busy} className={primary}>{busy ? 'Saving…' : 'Save Vendor'}</button>
        </div>
      </footer>
    </form>
  )
}
