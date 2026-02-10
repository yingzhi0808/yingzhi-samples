import type { Request, Response } from 'express'

import { Router } from 'express'

import { requireAuth } from '@/middlewares/auth.middleware'
import { destroySession } from '@/utils/session'

const logout = Router()

/**
 * 退出登录
 */
logout.post('/logout', requireAuth, handleLogout)

/**
 * 处理退出登录请求的函数
 */
export async function handleLogout(req: Request, res: Response) {
  await destroySession(req, res)
  res.json({})
}

export default logout
