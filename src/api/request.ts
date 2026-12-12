import { isAxiosError, type AxiosInstance, type AxiosResponse } from 'axios'
import { z } from 'zod'
import { apiClient } from './client'

export const apiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
})

type ErrorDetails = NonNullable<z.infer<typeof apiErrorSchema>['error']['details']>

export class ApiError extends Error {
  constructor(readonly status?: number, readonly code?: string, readonly details?: ErrorDetails) {
    super('API request failed')
  }
}

export async function requestApi<T>(
  send: (client: AxiosInstance) => Promise<AxiosResponse<unknown>>,
  schema: z.ZodType<T>,
  expectedStatus?: number,
): Promise<T> {
  if (!apiClient) throw new ApiError()

  let response: AxiosResponse<unknown>
  try {
    response = await send(apiClient)
  } catch (error) {
    if (isAxiosError<unknown>(error)) {
      const validation = apiErrorSchema.safeParse(error.response?.data).data?.error
      throw new ApiError(error.response?.status, validation?.code, validation?.details)
    }
    throw new ApiError()
  }

  const parsed = schema.safeParse(response.data)
  if (!parsed.success || (expectedStatus !== undefined && response.status !== expectedStatus)) {
    throw new ApiError(response.status)
  }
  return parsed.data
}
