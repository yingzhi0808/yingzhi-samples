import type { accountLockTypeEnumSchema } from '@/modules/verification/verification.validator'
import type { z } from 'zod'
import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  VERIFICATION_CODE_COOLDOWN_TIME,
  VERIFICATION_CODE_EXPIRATION_TIME,
  VERIFICATION_CODE_MAX_ATTEMPTS,
} from '../auth.constant'
import { loginWithCode, loginWithPassword } from './login.service'

vi.mock('@/services/email.service')

const testUser = {
  id: '',
  email: 'login.test@example.com',
  username: 'login_test_user',
  password: 'Password123!',
}

const testUserAgent = 'TestAgent/1.0'

beforeEach(async () => {
  vi.useFakeTimers()

  const hashedPassword = await hashPassword(testUser.password)
  const [createdUser] = await db
    .insert(users)
    .values({
      email: testUser.email,
      username: testUser.username,
      passwordHash: hashedPassword,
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

describe('login.service', () => {
  describe('loginWithCode', () => {
    it('成功使用有效验证码登录', async () => {
      const code = await sendVerificationCode(testUser.email, 'login')
      const startTime = new Date()
      vi.setSystemTime(startTime)

      const result = await loginWithCode(testUser.email, code, testUserAgent)

      expect(result.id).toEqual(testUser.id)
      expect(result.email).toEqual(testUser.email)

      const updatedUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(updatedUser?.lastLoginAt?.toISOString()).toBe(
        startTime.toISOString(),
      )
      expect(updatedUser?.lastLoginUserAgent).toBe(testUserAgent)

      const usedCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, testUser.email),
          eq(emailVerificationCodes.code, code),
          eq(emailVerificationCodes.purpose, 'login'),
        ),
      })
      expect(usedCode?.isUsed).toBe(true)
    })

    it('使用不存在的邮箱登录时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = '123456'
      await expect(
        loginWithCode('nonexistent@example.com', code),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
    })

    it('使用非活跃用户的邮箱登录时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = '123456'
      await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.id, testUser.id))

      await expect(loginWithCode(testUser.email, code)).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
    })

    it('邮箱验证码登录被锁定时抛出 TOO_MANY_ATTEMPTS', async () => {
      const code = '123456'
      await setAccountLock(
        testUser.id,
        'emailVerificationLogin',
        VERIFICATION_CODE_MAX_ATTEMPTS,
        VERIFICATION_CODE_COOLDOWN_TIME,
      )

      try {
        await loginWithCode(testUser.email, code)
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('尝试次数过多')
          expect(error.code).toBe(ErrorCode.TOO_MANY_ATTEMPTS)
          expect(error.status).toBe(429)
        }
      }
    })

    it('验证码验证失败时 (无效) 应抛出 INVALID_VERIFICATION_CODE', async () => {
      await sendVerificationCode(testUser.email, 'login')
      await expect(
        loginWithCode(testUser.email, 'wrongCode'),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationLogin'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })

    it('验证码验证失败时 (已过期) 应抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'login')
      vi.advanceTimersByTime(VERIFICATION_CODE_EXPIRATION_TIME + 1000)
      await expect(loginWithCode(testUser.email, code)).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
    })

    it('验证码验证失败时 (已被使用) 应抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'login')
      await db
        .update(emailVerificationCodes)
        .set({ isUsed: true })
        .where(eq(emailVerificationCodes.code, code))

      await expect(loginWithCode(testUser.email, code)).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationLogin'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })
  })

  describe('loginWithPassword', () => {
    it('成功使用有效密码登录', async () => {
      const startTime = new Date()
      vi.setSystemTime(startTime)

      await setAccountLock(testUser.id, 'passwordLogin', 1, -1000)

      const result = await loginWithPassword(
        testUser.email,
        testUser.password,
        testUserAgent,
      )

      expect(result.id).toEqual(testUser.id)
      expect(result.email).toEqual(testUser.email)

      const updatedUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(updatedUser?.lastLoginAt?.toISOString()).toBe(
        startTime.toISOString(),
      )
      expect(updatedUser?.lastLoginUserAgent).toBe(testUserAgent)

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'passwordLogin'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(0)
      expect(lockRecord?.lockedUntil).toBeNull()
    })

    it('使用不存在的邮箱登录时抛出 INVALID_CREDENTIALS', async () => {
      await expect(
        loginWithPassword('nonexistent@example.com', testUser.password),
      ).rejects.toThrowError(
        new AppError('邮箱或密码错误', ErrorCode.INVALID_CREDENTIALS, 400),
      )
    })

    it('使用非活跃用户的邮箱登录时抛出 INVALID_CREDENTIALS', async () => {
      await db
        .update(users)
        .set({ isActive: false })
        .where(eq(users.id, testUser.id))

      await expect(
        loginWithPassword(testUser.email, testUser.password),
      ).rejects.toThrowError(
        new AppError('邮箱或密码错误', ErrorCode.INVALID_CREDENTIALS, 400),
      )
    })

    it('账户因密码登录被锁定时抛出 ACCOUNT_LOCKED', async () => {
      await setAccountLock(
        testUser.id,
        'passwordLogin',
        VERIFICATION_CODE_MAX_ATTEMPTS,
        VERIFICATION_CODE_COOLDOWN_TIME,
      )

      try {
        await loginWithPassword(testUser.email, testUser.password)
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('账户已锁定')
          expect(error.code).toBe(ErrorCode.ACCOUNT_LOCKED)
          expect(error.status).toBe(403)
        }
      }
    })

    it('密码错误 (未达最大次数) 时抛出 INVALID_CREDENTIALS 并增加失败次数', async () => {
      await setAccountLock(testUser.id, 'passwordLogin', 1)

      try {
        await loginWithPassword(testUser.email, 'wrongPassword')
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('邮箱或密码错误')
          expect(error.code).toBe(ErrorCode.INVALID_CREDENTIALS)
          expect(error.status).toBe(400)
        }
      }

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'passwordLogin'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(2)
      expect(lockRecord?.lockedUntil).toBeNull()
    })

    it('密码错误 (达到最大次数) 时抛出 ACCOUNT_LOCKED 并设置锁定时间', async () => {
      await setAccountLock(
        testUser.id,
        'passwordLogin',
        VERIFICATION_CODE_MAX_ATTEMPTS - 1,
      )

      const lockStartTime = new Date()
      vi.setSystemTime(lockStartTime)
      const expectedLockUntil = dayjs(lockStartTime)
        .add(VERIFICATION_CODE_COOLDOWN_TIME, 'millisecond')
        .toDate()

      try {
        await loginWithPassword(testUser.email, 'wrongPassword')
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('邮箱或密码错误，尝试次数过多')
          expect(error.code).toBe(ErrorCode.ACCOUNT_LOCKED)
          expect(error.status).toBe(403)
        }
      }

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'passwordLogin'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(VERIFICATION_CODE_MAX_ATTEMPTS)
      expect(lockRecord?.lockedUntil?.getTime()).toBeCloseTo(
        expectedLockUntil.getTime(),
        -2,
      )
    })
  })
})
