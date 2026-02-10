import { and, eq, sql } from 'drizzle-orm'

import { db } from '@/db'
import { accountLocks, users } from '@/db/schema'
import { verifyCode } from '@/modules/verification/verification.service'

/**
 * 注销账号
 *
 * @param id 用户id
 * @param email 用户邮箱
 * @param code 验证码
 */
export async function deleteAccount(id: string, email: string, code: string) {
  await verifyCode(email, code, 'deleteAccount')

  const inactivePrefix = 'inactive_'
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        isActive: false,
        email: sql`${inactivePrefix} || ${users.email}`,
        username: sql`${inactivePrefix} || ${users.username}`,
      })
      .where(and(eq(users.id, id), eq(users.isActive, true)))

    await tx.delete(accountLocks).where(eq(accountLocks.userId, id))
  })
}
