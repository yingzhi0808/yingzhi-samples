import { z } from 'zod'

import { codeSchema } from '@/modules/verification/verification.validator'

import { emailSchema } from '../auth/auth.validator'

/**
 * 注销账号请求校验
 */
export const deleteAccountSchema = z.object({
  email: emailSchema,
  code: codeSchema,
})
