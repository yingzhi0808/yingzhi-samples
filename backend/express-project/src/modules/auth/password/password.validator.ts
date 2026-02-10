import { z } from 'zod'

import { codeSchema } from '@/modules/verification/verification.validator'

import { emailSchema, passwordSchema } from '../auth.validator'

/**
 * 重置密码请求校验
 */
export const resetPasswordConfirmSchema = z.object({
  email: emailSchema,
  code: codeSchema,
  newPassword: passwordSchema,
})
