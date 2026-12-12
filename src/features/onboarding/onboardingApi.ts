import type { AxiosResponse } from 'axios'
import { requestApi } from '../../api/request'
import {
  onboardingResponseSchema,
  type OnboardingRequest,
  type OnboardingResponse,
} from './onboardingContract'

export function createWeddingWorkspace(body: OnboardingRequest): Promise<OnboardingResponse> {
  return requestApi(
    (client) => client.post<unknown, AxiosResponse<unknown>, OnboardingRequest>(
      '/api/v1/weddings/onboarding', body, { headers: { 'Content-Type': 'application/json' } },
    ),
    onboardingResponseSchema,
    201,
  )
}
