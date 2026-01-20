import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, users } from '@/db/schema'
import { verifyCode } from '@/modules/verification/verification.service'
import { verifyPassword } from '@/utils/auth'
import dayjs from 'dayjs'
import { and, eq, gt, isNull, lt, or, sql } from 'drizzle-orm'
import {
  VERIFICATION_CODE_COOLDOWN_TIME,
  VERIFICATION_CODE_MAX_ATTEMPTS,
} from '../auth.constant'

/**
 * 邮箱验证码登录
 *
 * @param email 邮箱地址
 * @param code 验证码
 * @param userAgent 用户代理
 */
export async function loginWithCode(
  email: string,
  code: string,
  userAgent?: string,
) {
  const user = await db.query.users.findFirst({
    where: and(eq(users.email, email), eq(users.isActive, true)),
    columns: { id: true, email: true, username: true, avatar: true },
  })
  if (!user)
    throw new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400)

  await verifyCode(email, code, 'login')
  await db
    .update(users)
    .set({
      lastLoginAt: new Date(),
      lastLoginUserAgent: userAgent,
    })
    .where(eq(users.id, user.id))

  return user
}

/**
 * 密码登录
 *
 * @param email 邮箱地址
 * @param password 密码
 * @param userAgent 用户代理
 */
export async function loginWithPassword(
  email: string,
  password: string,
  userAgent?: string,
) {
  const user = await db.query.users.findFirst({
    where: and(eq(users.email, email), eq(users.isActive, true)),
    columns: {
      id: true,
      email: true,
      username: true,
      avatar: true,
      passwordHash: true,
    },
  })
  if (!user)
    throw new AppError('邮箱或密码错误', ErrorCode.INVALID_CREDENTIALS, 400)

  // 检查密码登录是否被锁定
  const lockRecord = await db.query.accountLocks.findFirst({
    where: and(
      eq(accountLocks.userId, user.id),
      eq(accountLocks.lockType, 'passwordLogin'),
      gt(accountLocks.lockedUntil, new Date()),
    ),
    columns: { lockedUntil: true },
  })
  if (lockRecord?.lockedUntil) {
    const remainingMinutes = Math.ceil(
      dayjs(lockRecord.lockedUntil).diff(dayjs()) / (60 * 1000),
    )
    throw new AppError(
      `账户已锁定，请${remainingMinutes}分钟后再试`,
      ErrorCode.ACCOUNT_LOCKED,
      403,
    )
  }

  const isPasswordValid = await verifyPassword(user.passwordHash, password)
  if (!isPasswordValid) {
    const updatedLockRecords = await db
      .insert(accountLocks)
      .values({
        userId: user.id,
        lockType: 'passwordLogin',
        failedAttempts: 1,
        lockedUntil: null,
      })
      .onConflictDoUpdate({
        target: [accountLocks.userId, accountLocks.lockType],
        set: {
          failedAttempts: sql`${accountLocks.failedAttempts} + 1`,
          updatedAt: new Date(),
        },
        where: or(
          isNull(accountLocks.lockedUntil),
          lt(accountLocks.lockedUntil, new Date()),
        ),
      })
      .returning({ failedAttempts: accountLocks.failedAttempts })

    // 检查是否需要锁定
    let shouldLock = false
    if (updatedLockRecords.length > 0) {
      if (
        updatedLockRecords[0].failedAttempts >= VERIFICATION_CODE_MAX_ATTEMPTS
      ) {
        shouldLock = true
      }
    }

    if (shouldLock) {
      const lockedUntil = dayjs()
        .add(VERIFICATION_CODE_COOLDOWN_TIME, 'millisecond')
        .toDate()
      await db
        .update(accountLocks)
        .set({ lockedUntil, updatedAt: new Date() })
        .where(
          and(
            eq(accountLocks.userId, user.id),
            eq(accountLocks.lockType, 'passwordLogin'),
          ),
        )
      const cooldownMinutes = VERIFICATION_CODE_COOLDOWN_TIME / (60 * 1000)
      throw new AppError(
        `邮箱或密码错误，尝试次数过多，账户已锁定${cooldownMinutes}分钟`,
        ErrorCode.ACCOUNT_LOCKED,
        403,
      )
    } else {
      throw new AppError('邮箱或密码错误', ErrorCode.INVALID_CREDENTIALS, 400)
    }
  }

  // 密码正确：重置锁定状态并更新用户登录信息
  await db.transaction(async (tx) => {
    await tx
      .update(accountLocks)
      .set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
      .where(
        and(
          eq(accountLocks.userId, user.id),
          eq(accountLocks.lockType, 'passwordLogin'),
          gt(accountLocks.failedAttempts, 0),
        ),
      )

    await tx
      .update(users)
      .set({
        lastLoginAt: new Date(),
        lastLoginUserAgent: userAgent,
      })
      .where(eq(users.id, user.id))
  })

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
  }
}
