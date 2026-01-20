import type { NextFunction, Request, Response } from 'express'
import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { users } from '@/db/schema'
import { destroySession } from '@/utils/session'
import { and, eq } from 'drizzle-orm'
import { isNullish } from 'radashi'
/**
 * 要求用户必须登录
 * 验证 session 中是否存在 userId，并校验该用户在数据库中存在且处于激活状态
 * 如果验证失败，返回 401 错误
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const userId = req.session.userId

  if (!isNullish(userId)) {
    const user = await db.query.users.findFirst({
      where: and(eq(users.id, userId), eq(users.isActive, true)),
    })
    if (user) {
      req.user = user
      return next()
    }
  }

  await destroySession(req, res)

  throw new AppError('未登录或会话已过期', ErrorCode.UNAUTHORIZED, 401)
}
