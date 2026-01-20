import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
import { and, eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAccount } from './account.service'

vi.mock('@/services/email.service')

const testUser = {
  id: '',
  email: 'account.test@example.com',
  username: 'account_test_user',
  password: 'Str0ngP@ssw0rd!',
}

beforeEach(async () => {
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
  vi.restoreAllMocks()
})

describe('account.service', () => {
  describe('deleteAccount', () => {
    it('成功注销账号并清除锁定记录', async () => {
      const validCode = await sendVerificationCode(
        testUser.email,
        'deleteAccount',
      )

      await db.insert(accountLocks).values({
        userId: testUser.id,
        lockType: 'passwordLogin',
        failedAttempts: 1,
        lockedUntil: null,
      })

      await deleteAccount(testUser.id, testUser.email, validCode)

      const user = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(user?.isActive).toBe(false)
      expect(user?.email).toBe(`inactive_${testUser.email}`)
      expect(user?.username).toBe(`inactive_${testUser.username}`)

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, validCode),
      })
      expect(dbCode?.isUsed).toBe(true)

      const locks = await db.query.accountLocks.findMany({
        where: eq(accountLocks.userId, testUser.id),
      })
      expect(locks.length).toBe(0)
    })

    it('验证码错误时应抛出错误并增加失败次数', async () => {
      await sendVerificationCode(testUser.email, 'deleteAccount')
      const invalidCode = 'wrongCode'

      await expect(
        deleteAccount(testUser.id, testUser.email, invalidCode),
      ).rejects.toThrowError(
        new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400),
      )

      const user = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(user?.isActive).toBe(true)
      expect(user?.email).toBe(testUser.email)
      expect(user?.username).toBe(testUser.username)

      const lockRecord = await db.query.accountLocks.findFirst({
        where: and(
          eq(accountLocks.userId, testUser.id),
          eq(accountLocks.lockType, 'emailVerificationDeleteAccount'),
        ),
      })
      expect(lockRecord?.failedAttempts).toBe(1)
    })
  })
})
