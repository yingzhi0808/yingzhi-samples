import type { Request, Response } from 'express'
import type { z } from 'zod'
import { zodValidation } from '@/middlewares/zod-validation.middleware'
import { destroySession } from '@/utils/session'
import { Router } from 'express'
import { resetPassword } from './password.service'
import { resetPasswordConfirmSchema } from './password.validator'

type ResetPasswordRequestBody = z.infer<typeof resetPasswordConfirmSchema>

export interface ResetPasswordRequest extends Request {
  body: ResetPasswordRequestBody
}

const passwordRouter = Router()

/**
 * 重置密码
 */
passwordRouter.post(
  '/reset-password',
  zodValidation({ body: resetPasswordConfirmSchema }),
  handleResetPassword,
)

/**
 * 处理重置密码请求的函数
 */
export async function handleResetPassword(
  req: ResetPasswordRequest,
  res: Response,
) {
  const { email, code, newPassword } = req.body
  await resetPassword(email, code, newPassword)
  await destroySession(req, res)
  res.json({})
}

export default passwordRouter
