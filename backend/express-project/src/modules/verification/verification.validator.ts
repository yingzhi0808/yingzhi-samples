import { z } from 'zod'

import { accountLockTypeEnum, verificationPurposeEnum } from '@/db/schema'
import { VERIFICATION_CODE_LENGTH } from '@/modules/auth/auth.constant' // Updated import path
import { emailSchema } from '@/modules/auth/auth.validator' // Updated import path

/**
 * 验证码校验规则
 */
export const codeSchema = z
  .string({ required_error: '请输入验证码' })
  .length(VERIFICATION_CODE_LENGTH, {
    message: `验证码长度必须为${VERIFICATION_CODE_LENGTH}位`,
  })

/**
 * 验证码用途校验规则
 */
export const purposeSchema = z.enum(verificationPurposeEnum.enumValues, {
  required_error: '请选择验证码用途',
})

/**
 * 账户锁定类型校验规则
 */
export const accountLockTypeEnumSchema = z.enum(accountLockTypeEnum.enumValues)

/**
 * 发送验证码请求校验
 */
export const sendVerificationCodeSchema = z.object({
  email: emailSchema,
  purpose: purposeSchema,
})
