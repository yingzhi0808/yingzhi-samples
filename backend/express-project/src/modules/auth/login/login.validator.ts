import { codeSchema } from '@/modules/verification/verification.validator'
import { z } from 'zod'
import { emailSchema } from '../auth.validator'

/**
 * 使用邮箱验证码登录校验
 */
export const verifyCodeLoginSchema = z.object({
  email: emailSchema,
  code: codeSchema,
})

/**
 * 使用邮箱密码登录校验
 */
export const passwordLoginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: '请输入密码' })
    .min(1, { message: '请输入密码' }),
})
