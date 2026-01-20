import type { Request, Response } from 'express'
import type { z } from 'zod'
import { requireAuth } from '@/middlewares/auth.middleware'
import { zodValidation } from '@/middlewares/zod-validation.middleware'
import { destroySession } from '@/utils/session'
import { Router } from 'express'
import { deleteAccount } from './account.service'
import { deleteAccountSchema } from './account.validator'

type DeleteAccountRequestBody = z.infer<typeof deleteAccountSchema>

export interface DeleteAccountRequest extends Request {
  body: DeleteAccountRequestBody
}

const accountRouter = Router()

/**
 * 注销账号
 */
accountRouter.delete(
  '/delete-account',
  requireAuth,
  zodValidation({ body: deleteAccountSchema }),
  handleDeleteAccount,
)

/**
 * 处理注销账号请求的函数
 */
export async function handleDeleteAccount(
  req: DeleteAccountRequest,
  res: Response,
) {
  const userId = req.session.userId!
  const { email, code } = req.body

  await deleteAccount(userId, email, code)
  await destroySession(req, res)
  res.json({})
}

export default accountRouter
