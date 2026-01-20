import type { accountLockTypeEnumSchema } from '@/modules/verification/verification.validator'
import type { z } from 'zod'
import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { VERIFICATION_CODE_EXPIRATION_TIME } from '@/modules/auth/auth.constant'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword, verifyPassword } from '@/utils/auth'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetPassword } from './password.service'

vi.mock('@/services/email.service')

const testUser = {
  id: '',
  email: 'password.test@example.com',
  username: 'password_test_user',
  initialPassword: 'Password123!',
  newPassword: 'NewPassword456!',
}

let initialPasswordHash: string

beforeEach(async () => {
  vi.useFakeTimers()

  initialPasswordHash = await hashPassword(testUser.initialPassword)
  const [createdUser] = await db
    .insert(users)
    .values({
      email: testUser.email,
      username: testUser.username,
      passwordHash: initialPasswordHash,
      isActive: true,
    })
    .returning({ id: users.id })
  testUser.id = createdUser.id
})

afterEach(async () => {
  await reset(db, { users, emailVerificationCodes, accountLocks })
  vi.useRealTimers()
  vi.restoreAllMocks()
})

async function setAccountLock(
  userId: string,
  lockType: z.infer<typeof accountLockTypeEnumSchema>,
  failedAttempts: number,
  lockedUntilOffsetMs: number | null = null,
) {
  await db
    .insert(accountLocks)
    .values({
      userId,
      lockType,
      failedAttempts,
      lockedUntil:
        lockedUntilOffsetMs === null
          ? null
          : dayjs().add(lockedUntilOffsetMs).toDate(),
    })
    .onConflictDoUpdate({
      target: [accountLocks.userId, accountLocks.lockType],
      set: {
        failedAttempts,
        lockedUntil:
          lockedUntilOffsetMs === null
            ? null
            : dayjs().add(lockedUntilOffsetMs).toDate(),
      },
    })
}

describe('password.service', () => {
  describe('resetPassword', () => {
    it('成功使用有效验证码重置密码', async () => {
      const code = await sendVerificationCode(testUser.email, 'resetPassword')
      await resetPassword(testUser.email, code, testUser.newPassword)

      // 验证数据库状态
      const updatedUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(updatedUser?.passwordHash).not.toBe(initialPasswordHash)

      // 验证新密码有效性
      const isNewPasswordValid = await verifyPassword(
        updatedUser!.passwordHash,
        testUser.newPassword,
      )
      expect(isNewPasswordValid).toBe(true)

      // 验证旧密码无效性
      const isOldPasswordValid = await verifyPassword(
        updatedUser!.passwordHash,
        testUser.initialPassword,
      )
      expect(isOldPasswordValid).toBe(false)

      // 验证验证码已被使用
      const usedCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(usedCode?.isUsed).toBe(true)
    })

    it('成功重置密码后应清除所有账户锁定记录', async () => {
      const code = await sendVerificationCode(testUser.email, 'resetPassword')
      await setAccountLock(testUser.id, 'passwordLogin', 3, 3600 * 1000)
      await setAccountLock(
        testUser.id,
        'emailVerificationResetPassword',
        1,
        null,
      )

      await resetPassword(testUser.email, code, testUser.newPassword)

      const locks = await db.query.accountLocks.findMany({
        where: eq(accountLocks.userId, testUser.id),
      })
      expect(locks.length).toBe(0)
    })

    it('尝试为不存在的用户重置密码时抛出 USER_NOT_FOUND', async () => {
      const code = '123456'
      await expect(
        resetPassword('nonexistent@example.com', code, testUser.newPassword),
      ).rejects.toThrowError(
        new AppError('用户不存在', ErrorCode.USER_NOT_FOUND, 404),
      )
    })

    it('尝试为非活跃用户重置密码时抛出 USER_NOT_FOUND', async () => {
      await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.id, testUser.id))
      const code = await sendVerificationCode(testUser.email, 'resetPassword')
      await expect(
        resetPassword(testUser.email, code, testUser.newPassword),
      ).rejects.toThrowError(
        new AppError('用户不存在', ErrorCode.USER_NOT_FOUND, 404),
      )
    })

    it('使用无效验证码重置密码时抛出 INVALID_VERIFICATION_CODE 并增加失败次数', async () => {
      await sendVerificationCode(testUser.email, 'resetPassword')

      await expect(
        resetPassword(testUser.email, 'wrongCode', testUser.newPassword),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(dbUser?.passwordHash).toBe(initialPasswordHash)

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationResetPassword'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })

    it('使用过期验证码重置密码时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'resetPassword')
      vi.advanceTimersByTime(VERIFICATION_CODE_EXPIRATION_TIME + 1000)
      await expect(
        resetPassword(testUser.email, code, testUser.newPassword),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(dbUser?.passwordHash).toBe(initialPasswordHash)
    })

    it('使用已被使用的验证码重置密码时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'resetPassword')
      await db
        .update(emailVerificationCodes)
        .set({ isUsed: true })
        .where(eq(emailVerificationCodes.code, code))
      await expect(
        resetPassword(testUser.email, code, testUser.newPassword),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(dbUser?.passwordHash).toBe(initialPasswordHash)
    })
  })
})
