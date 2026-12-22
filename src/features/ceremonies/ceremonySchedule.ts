import { z } from 'zod'

const timeZone = 'Asia/Kolkata'
const dateLabel = new Intl.DateTimeFormat('en-IN', { timeZone, day: 'numeric', month: 'short', year: 'numeric' })
const timeLabel = new Intl.DateTimeFormat('en-IN', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
const picker = new Intl.DateTimeFormat('sv-SE', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export const istInput = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Choose a date and time.')
  .pipe(z.iso.datetime({ local: true, precision: -1, error: 'Choose a valid date and time.' }))

export function istToUtc(value: string) {
  return new Date(`${value}:00+05:30`).toISOString()
}

export function utcToIstInput(value: string) {
  const parts = picker.formatToParts(new Date(value))
  const get = (part: Intl.DateTimeFormatPartTypes) => parts.find(({ type }) => type === part)?.value
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

export function displaySchedule(startTime: string, endTime: string) {
  const start = new Date(startTime)
  const end = new Date(endTime)
  const firstDay = dateLabel.format(start)
  const lastDay = dateLabel.format(end)
  const firstTime = timeLabel.format(start).toUpperCase()
  const lastTime = timeLabel.format(end).toUpperCase()
  return `${firstDay} · ${firstTime} – ${lastDay === firstDay ? '' : `${lastDay} · `}${lastTime} IST`
}
