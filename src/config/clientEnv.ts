import { z } from 'zod'

const apiOrigin = z.string().refine((value) => {
  try {
    const url = new URL(value)
    const localDevelopment = import.meta.env.DEV && url.protocol === 'http:' && url.hostname === 'localhost'
    return url.origin === value && !url.hostname.endsWith('.invalid')
      && (url.protocol === 'https:' || localDevelopment)
  } catch {
    return false
  }
})
const googleClientId = z.string().regex(/^[\w-]+\.apps\.googleusercontent\.com$/).refine(
  (value) => value !== 'your-client-id.apps.googleusercontent.com',
)

export const clientEnv = {
  apiOrigin: apiOrigin.safeParse(import.meta.env.VITE_API_ORIGIN).data,
  googleClientId: googleClientId.safeParse(import.meta.env.VITE_GOOGLE_CLIENT_ID).data,
}
