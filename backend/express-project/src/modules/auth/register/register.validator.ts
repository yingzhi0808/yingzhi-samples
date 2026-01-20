import { codeSchema } from '@/modules/verification/verification.validator'
import { z } from 'zod'
import { emailSchema, passwordSchema } from '../auth.validator'

/**
 * 注册请求校验
 */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  code: codeSchema,
})
