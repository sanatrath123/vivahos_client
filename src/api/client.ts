import axios from 'axios'
import { clientEnv } from '../config/clientEnv'

export const apiClient = clientEnv.apiOrigin
  ? axios.create({
      baseURL: clientEnv.apiOrigin,
      withCredentials: true,
      timeout: 15_000,
      headers: { Accept: 'application/json' },
    })
  : undefined
