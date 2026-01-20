import { z } from 'zod'

/**
 * 邮箱校验规则
 */
export const emailSchema = z
  .string({ required_error: '请输入邮箱' })
  .email({ message: '请输入有效的邮箱地址' })
  .max(255, { message: '邮箱地址过长' })

/**
 * 密码校验规则
 */
export const passwordSchema = z
  .string({ required_error: '请输入密码' })
  .min(8, { message: '密码最少8个字符' })
  .max(50, { message: '密码最多50个字符' })
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: '密码必须包含至少一个小写字母、一个大写字母和一个数字',
  })
