import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { VERIFICATION_CODE_EXPIRATION_TIME } from '@/modules/auth/auth.constant'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
import { eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { register } from './register.service'

vi.mock('@/services/email.service')

const testUser = {
  email: 'register.test@example.com',
  password: 'Password123!',
}

beforeEach(async () => {
  vi.useFakeTimers()
})

afterEach(async () => {
  await reset(db, { users, emailVerificationCodes, accountLocks })
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('register.service', () => {
  describe('register', () => {
    it('成功使用有效验证码注册', async () => {
      const code = await sendVerificationCode(testUser.email, 'register')

      const newUserResult = await register(
        testUser.email,
        testUser.password,
        code,
      )

      expect(newUserResult).toHaveProperty('id')
      const userId = newUserResult.id

      // 验证数据库状态
      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
      })
      expect(dbUser?.email).toBe(testUser.email)
      const baseUsername = testUser.email.split('@')[0]
      const escapedBaseUsername = baseUsername.replace(/\./g, '\\.')
      expect(dbUser?.username).toMatch(
        new RegExp(`^${escapedBaseUsername}_[a-z0-9]+$`),
      )
      expect(dbUser?.passwordHash).not.toBeNull()
      expect(dbUser?.passwordHash).not.toBe('')
      expect(dbUser?.isActive).toBe(true)

      // 验证验证码已被使用
      const usedCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(usedCode?.isUsed).toBe(true)
    })

    it('使用无效验证码注册时抛出 INVALID_VERIFICATION_CODE', async () => {
      // 发送验证码，但注册时使用错误代码
      await sendVerificationCode(testUser.email, 'register')

      await expect(
        register(testUser.email, testUser.password, 'wrongCode'),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 验证没有创建用户
      const dbUser = await db.query.users.findFirst({
        where: eq(users.email, testUser.email),
      })
      expect(dbUser).toBeUndefined()
    })

    it('使用过期验证码注册时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'register')

      // 快进时间使验证码过期
      vi.advanceTimersByTime(VERIFICATION_CODE_EXPIRATION_TIME + 1000)

      await expect(
        register(testUser.email, testUser.password, code),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      // 验证没有创建用户
      const dbUser = await db.query.users.findFirst({
        where: eq(users.email, testUser.email),
      })
      expect(dbUser).toBeUndefined()
    })

    it('使用已被使用的验证码注册时抛出 INVALID_VERIFICATION_CODE', async () => {
      const code = await sendVerificationCode(testUser.email, 'register')

      // 手动标记验证码为已使用（或者成功注册一次）
      await db
        .update(emailVerificationCodes)
        .set({ isUsed: true })
        .where(eq(emailVerificationCodes.code, code))

      await expect(
        register(testUser.email, testUser.password, code),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )
    })

    it('尝试注册已被占用的邮箱时 (数据库约束) 抛出错误', async () => {
      // 注意：sendVerificationCode 本身会检查邮箱是否已注册 (ErrorCode.EMAIL_TAKEN)
      // 此处测试的是，如果绕过 sendVerificationCode 的检查或发生并发，
      // register 函数在尝试插入时因数据库约束失败的情况

      const code = await sendVerificationCode(testUser.email, 'register')

      // 在注册前手动插入相同邮箱的用户 (模拟并发冲突)
      const hashedPassword = await hashPassword('anotherPassword')
      await db.insert(users).values({
        email: testUser.email,
        username: 'existing_user',
        passwordHash: hashedPassword,
      })

      await expect(
        register(testUser.email, testUser.password, code),
      ).rejects.toThrow()

      // 验证原始手动插入的用户仍然存在
      const existingDbUser = await db.query.users.findFirst({
        where: eq(users.email, testUser.email),
      })
      expect(existingDbUser).toBeDefined()
      expect(existingDbUser?.username).toBe('existing_user')

      // 验证验证码是否被错误地标记为已使用 (verifyCode 在插入失败前执行)
      const codeState = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, code),
      })
      expect(codeState?.isUsed).toBe(true)
    })
  })
})
