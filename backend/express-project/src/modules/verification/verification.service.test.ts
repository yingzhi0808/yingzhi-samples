import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import {
  VERIFICATION_CODE_COOLDOWN_TIME,
  VERIFICATION_CODE_EXPIRATION_TIME,
  VERIFICATION_CODE_MAX_ATTEMPTS,
  VERIFICATION_CODE_SEND_FREQUENCY_LIMIT,
} from '@/modules/auth/auth.constant'
import * as emailService from '@/services/email.service'
import { hashPassword } from '@/utils/auth'
import dayjs from 'dayjs'
import { and, eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isEmailRegistered,
  sendVerificationCode,
  verifyCode,
} from './verification.service'

const testUser = {
  id: '',
  email: 'verification.test@example.com',
  username: 'verification_test_user',
  password: 'Str0ngP@ssw0rd!',
}

beforeEach(async () => {
  vi.useFakeTimers()
  const hashedPassword = await hashPassword(testUser.password)
  const [createdUser] = await db
    .insert(users)
    .values({
      email: testUser.email,
      username: testUser.username,
      passwordHash: hashedPassword,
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

describe('verification.service', () => {
  describe('sendVerificationCode', () => {
    it('登录用途 - 成功发送验证码', async () => {
      const purpose = 'login'
      // 模拟邮件发送成功
      const sendEmailSpy = vi
        .spyOn(emailService, 'sendVerificationCodeEmail')
        .mockResolvedValue(true)

      const code = await sendVerificationCode(testUser.email, purpose)

      // 断言邮件服务被正确调用
      expect(sendEmailSpy).toHaveBeenCalledWith(testUser.email, code, purpose)

      // 断言验证码已存入数据库
      const dbCodeData = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(dbCodeData).toEqual(
        expect.objectContaining({
          code,
          purpose,
          isUsed: false,
        }),
      )
      // 断言过期时间正确设置
      const expectedExpiresAt = dayjs()
        .add(VERIFICATION_CODE_EXPIRATION_TIME)
        .toDate()
      expect(dbCodeData!.expiresAt.getTime()).toBeCloseTo(
        expectedExpiresAt.getTime(),
        -2, // 允许几毫秒的误差
      )
    })

    it('注册用途 - 邮箱未注册时成功发送验证码', async () => {
      const purpose = 'register'
      // 先删除 beforeEach 创建的用户，模拟未注册场景
      await db.delete(users).where(eq(users.id, testUser.id))

      const sendEmailSpy = vi
        .spyOn(emailService, 'sendVerificationCodeEmail')
        .mockResolvedValue(true)

      const code = await sendVerificationCode(testUser.email, purpose)

      expect(sendEmailSpy).toHaveBeenCalledWith(testUser.email, code, purpose)

      const dbCodeData = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(dbCodeData).toEqual(
        expect.objectContaining({
          code,
          purpose,
          isUsed: false,
        }),
      )
    })

    it('注册用途 - 邮箱已注册时应抛出 EMAIL_TAKEN 错误', async () => {
      const purpose = 'register'
      // 用户已在 beforeEach 中创建
      const sendEmailSpy = vi.spyOn(emailService, 'sendVerificationCodeEmail')

      // 断言抛出特定错误
      await expect(
        sendVerificationCode(testUser.email, purpose),
      ).rejects.toThrow(
        new AppError('邮箱已被注册', ErrorCode.EMAIL_TAKEN, 400),
      )
      // 断言邮件未发送且验证码未存储
      expect(sendEmailSpy).not.toHaveBeenCalled()
      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.email, testUser.email),
      })
      expect(dbCode).toBeUndefined()
    })

    it('发送频率过快时应抛出 RATE_LIMIT_EXCEEDED 错误', async () => {
      const purpose = 'login'
      // 首次发送
      await sendVerificationCode(testUser.email, purpose)

      // 快进时间，但未达到频率限制时间
      vi.advanceTimersByTime(VERIFICATION_CODE_SEND_FREQUENCY_LIMIT / 2)
      const sendEmailSpy = vi.spyOn(emailService, 'sendVerificationCodeEmail')

      // 断言抛出频率限制错误
      try {
        await sendVerificationCode(testUser.email, purpose)
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('验证码发送过于频繁')
          expect(error.code).toBe(ErrorCode.RATE_LIMIT_EXCEEDED)
          expect(error.status).toBe(429)
        }
      }

      expect(sendEmailSpy).not.toHaveBeenCalled()
    })

    it('发送新验证码时应将旧的未使用验证码标记为已使用', async () => {
      const purpose = 'login'
      // 发送旧验证码
      const oldCode = await sendVerificationCode(testUser.email, purpose)
      // 快进时间，确保超过发送频率限制，但不让旧码过期
      vi.advanceTimersByTime(VERIFICATION_CODE_SEND_FREQUENCY_LIMIT + 1000)

      const sendEmailSpy = vi
        .spyOn(emailService, 'sendVerificationCodeEmail')
        .mockResolvedValue(true)

      // 发送新验证码
      const newCode = await sendVerificationCode(testUser.email, purpose)

      // 验证旧验证码已被标记为已使用
      const dbOldCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, oldCode),
      })
      expect(sendEmailSpy).toHaveBeenCalledOnce()
      expect(dbOldCode?.isUsed).toBe(true)

      // 验证新验证码是未使用的
      const dbNewCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, newCode),
      })
      expect(dbNewCode?.isUsed).toBe(false)
    })

    it('邮件发送失败时不应抛出错误，但验证码仍应保存', async () => {
      const purpose = 'login'
      const emailError = new Error('SMTP 服务器故障')
      const sendEmailSpy = vi
        .spyOn(emailService, 'sendVerificationCodeEmail')
        .mockRejectedValue(emailError)

      const code = await sendVerificationCode(testUser.email, purpose)
      expect(sendEmailSpy).toHaveBeenCalledOnce()
      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(dbCode?.isUsed).toEqual(false)
      expect(dbCode?.code).toEqual(code)
    })
  })

  describe('verifyCode', () => {
    // 使用 'login' purpose, 对应 lockType 'emailVerificationLogin'
    const purpose = 'login'
    const lockType = 'emailVerificationLogin'

    /** 辅助函数：插入或更新锁定记录 */
    async function setLock(
      failedAttempts: number,
      lockedUntilOffsetMs: number | null = null, // 默认不锁定
    ) {
      await db
        .insert(accountLocks)
        .values({
          userId: testUser.id, // 使用全局 testUser.id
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

    it('成功验证有效验证码', async () => {
      // 用户已在 beforeEach 中创建
      const validCode = await sendVerificationCode(testUser.email, purpose)

      await expect(
        verifyCode(testUser.email, validCode, purpose),
      ).resolves.toBeUndefined()

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, testUser.email),
          eq(emailVerificationCodes.code, validCode),
        ),
      })
      expect(dbCode?.isUsed).toBe(true)
    })

    it('验证码错误时应抛出 INVALID_VERIFICATION_CODE 错误并增加失败次数', async () => {
      const wrongCode = '654321'
      await sendVerificationCode(testUser.email, purpose)

      await expect(
        verifyCode(testUser.email, wrongCode, purpose),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 验证 accountLocks 失败次数增加
      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, lockType),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
      expect(lockRecord?.lockedUntil).toBeNull()
    })

    it('验证码已过期时应抛出 INVALID_VERIFICATION_CODE 错误', async () => {
      const validCode = await sendVerificationCode(testUser.email, purpose)
      vi.advanceTimersByTime(VERIFICATION_CODE_EXPIRATION_TIME + 1000)

      await expect(
        verifyCode(testUser.email, validCode, purpose),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 验证 accountLocks 失败次数增加
      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, lockType),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })

    it('验证码已被使用时应抛出 INVALID_VERIFICATION_CODE 错误', async () => {
      const validCode = await sendVerificationCode(testUser.email, purpose)
      await db
        .update(emailVerificationCodes)
        .set({ isUsed: true })
        .where(
          and(
            eq(emailVerificationCodes.email, testUser.email),
            eq(emailVerificationCodes.code, validCode),
          ),
        )

      await expect(
        verifyCode(testUser.email, validCode, purpose),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 验证 accountLocks 失败次数增加
      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, lockType),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })

    it('验证码用途错误时不应影响目标用途的锁定计数 (因为 lockType 不同)', async () => {
      const validCode = await sendVerificationCode(testUser.email, purpose) // purpose = 'login'
      const wrongPurpose = 'resetPassword' // 假设这个 purpose 存在且映射到不同 lockType

      await expect(
        verifyCode(testUser.email, validCode, wrongPurpose),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 检查 login lockType 的记录，失败次数应为 0 或记录不存在
      const loginLockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationLogin'),
        ),
      })
      expect(loginLockRecord?.failedAttempts ?? 0).toBe(0)

      // 检查 resetPassword lockType 的记录，失败次数应为 1
      const resetLockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationResetPassword'), // 假设的 lockType
        ),
      })
      expect(resetLockRecord?.failedAttempts).toBe(1)
    })

    it('达到最大失败次数时应抛出 TOO_MANY_ATTEMPTS 并锁定账户', async () => {
      await sendVerificationCode(testUser.email, purpose)
      await setLock(VERIFICATION_CODE_MAX_ATTEMPTS - 1)

      try {
        await verifyCode(testUser.email, 'wrongCode', purpose)
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('尝试次数过多')
          expect(error.code).toBe(ErrorCode.TOO_MANY_ATTEMPTS)
          expect(error.status).toBe(429)
        }
      }

      // 验证 accountLocks 锁定记录
      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, lockType),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(VERIFICATION_CODE_MAX_ATTEMPTS)
      expect(lockRecord?.lockedUntil).toBeDefined()
      expect(dayjs(lockRecord?.lockedUntil).isAfter(dayjs())).toBe(true)
    })

    it('账户已锁定时应立即抛出 TOO_MANY_ATTEMPTS 错误', async () => {
      await setLock(
        VERIFICATION_CODE_MAX_ATTEMPTS,
        VERIFICATION_CODE_COOLDOWN_TIME,
      )

      try {
        await verifyCode(testUser.email, 'anycode', purpose)
      } catch (error) {
        expect(error).toBeInstanceOf(AppError)
        if (error instanceof AppError) {
          expect(error.message).toContain('尝试次数过多')
          expect(error.code).toBe(ErrorCode.TOO_MANY_ATTEMPTS)
          expect(error.status).toBe(429)
        }
      }
    })

    it('成功验证后应重置失败次数和锁定状态', async () => {
      const validCode = await sendVerificationCode(testUser.email, purpose)
      await setLock(2) // 预设失败次数

      await verifyCode(testUser.email, validCode, purpose)

      // 验证 accountLocks 记录已被重置
      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, lockType),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(0)
      expect(lockRecord?.lockedUntil).toBeNull()

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, testUser.email),
          eq(emailVerificationCodes.code, validCode),
        ),
      })
      expect(dbCode?.isUsed).toBe(true)
    })

    it('注册用途 - 验证码错误时不应创建锁定记录', async () => {
      const registerPurpose = 'register'
      // 确保 beforeEach 创建的用户被删除，模拟注册场景
      await db.delete(users).where(eq(users.id, testUser.id))
      // 发送注册验证码
      await sendVerificationCode(testUser.email, registerPurpose)

      await expect(
        verifyCode(testUser.email, 'wrongCode', registerPurpose),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 确认没有为该用户创建任何锁定记录
      const lockRecords = await db.query.accountLocks.findMany({
        // 这里不能用 testUser.id，因为它可能未定义或指向已删除用户
        // 但由于我们只关心是否创建了记录，可以直接查询表
      })
      // 或者更精确地，根据 email 查 users 表（此时应为空），再用 userId 查 lock (也会为空)
      const userAfter = await db.query.users.findFirst({
        where: eq(users.email, testUser.email),
      })
      expect(userAfter).toBeUndefined()
      // 由于没有 user.id, 无法直接查 lock, 但上面的 expect 证明了 verifyCode 的 user 分支没执行
      expect(lockRecords.length).toBe(0) // 确认没有创建任何锁定记录
    })

    it('尝试为不存在的用户验证非注册用途验证码时应抛出错误', async () => {
      const nonExistentEmail = 'nouser@example.com'
      const purposeForNonExistent = 'login' // 非注册用途
      const dummyCode = '123456'

      // 确认用户确实不存在
      const userBefore = await db.query.users.findFirst({
        where: eq(users.email, nonExistentEmail),
      })
      expect(userBefore).toBeUndefined()

      // 断言调用 verifyCode 会抛出预期的错误
      await expect(
        verifyCode(nonExistentEmail, dummyCode, purposeForNonExistent),
      ).rejects.toThrow(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 确认表中的记录数没有增加 (如果可以保证测试开始时表是空的)
      const locks = await db.query.accountLocks.findMany()
      expect(locks.length).toBe(0) // 假设 beforeEach/afterEach 清理了表
    })
  })

  describe('isEmailRegistered', () => {
    it('邮箱未注册时应成功返回', async () => {
      await db.delete(users).where(eq(users.id, testUser.id))
      await expect(isEmailRegistered(testUser.email)).resolves.toBeUndefined()
    })

    it('邮箱已注册时应抛出 EMAIL_TAKEN 错误', async () => {
      // 用户已在 beforeEach 创建
      await expect(isEmailRegistered(testUser.email)).rejects.toThrow(
        new AppError('邮箱已被注册', ErrorCode.EMAIL_TAKEN, 400),
      )
    })
  })
})
