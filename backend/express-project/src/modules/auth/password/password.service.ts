import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, users } from '@/db/schema'
import { verifyCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
import { and, eq } from 'drizzle-orm'

/**
 * 重置密码
 *
 * @param email 邮箱地址
 * @param code 验证码
 * @param newPassword 新密码
 */
export async function resetPassword(
  email: string,
  code: string,
  newPassword: string,
) {
  // 查找用户
  const user = await db.query.users.findFirst({
    where: and(eq(users.email, email), eq(users.isActive, true)),
    columns: { id: true },
  })

  if (!user) throw new AppError('用户不存在', ErrorCode.USER_NOT_FOUND, 404)

  // 验证验证码
  await verifyCode(email, code, 'resetPassword')

  // 哈希新密码
  const passwordHash = await hashPassword(newPassword)

  // 在事务中更新密码并清除所有相关锁定记录
  await db.transaction(async (tx) => {
    // 1. 更新用户密码
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id))

    // 2. 清除该用户的所有账户锁定记录
    await tx.delete(accountLocks).where(eq(accountLocks.userId, user.id))
  })
}
