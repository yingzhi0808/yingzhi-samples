import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword, verifyPassword } from '@/utils/auth'
import { and, eq } from 'drizzle-orm'
import { reset } from 'drizzle-seed'
import supertest from 'supertest'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

vi.mock('@/services/email.service')

let app: Express
let agent: ReturnType<typeof supertest.agent>

const testUser = {
  id: '',
  email: 'password.controller.test@example.com',
  username: 'password_ctrl_test',
  initialPassword: 'Password123!',
  newPassword: 'NewPassword456!',
}

let initialPasswordHash: string

beforeAll(async () => {
  app = await createApp()
})

beforeEach(async () => {
  agent = supertest.agent(app)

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
  vi.restoreAllMocks()
})

describe('password.controller', () => {
  describe('POST /api/auth/reset-password', () => {
    it('提供有效信息时应成功重置密码，销毁 session', async () => {
      // 先登录以创建 session
      await agent.post('/api/auth/login/password').send({
        email: testUser.email,
        password: testUser.initialPassword,
      })

      const validCode = await sendVerificationCode(
        testUser.email,
        'resetPassword',
      )

      const resetResponse = await agent
        .post('/api/auth/reset-password')
        .send({
          email: testUser.email,
          code: validCode,
          newPassword: testUser.newPassword,
        })
        .expect(200)

      expect(resetResponse.body.success).toBe(true)
      expect(resetResponse.body.data).toEqual({})

      const updatedUser = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(updatedUser?.passwordHash).not.toBe(initialPasswordHash)
      const isNewPasswordValid = await verifyPassword(
        updatedUser!.passwordHash,
        testUser.newPassword,
      )
      expect(isNewPasswordValid).toBe(true)

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, validCode),
      })
      expect(dbCode?.isUsed).toBe(true)

      // 尝试访问需要认证的端点
      const profileResponse = await agent
        .get('/api/profile/get-current-user')
        .expect(401)
      expect(profileResponse.body.success).toBe(false)
      expect(profileResponse.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })

    it('提供无效验证码时应返回 400 INVALID_VERIFICATION_CODE 并增加失败次数', async () => {
      await sendVerificationCode(testUser.email, 'resetPassword')

      const invalidCode = '000000'
      const response = await agent
        .post('/api/auth/reset-password')
        .send({
          email: testUser.email,
          code: invalidCode,
          newPassword: testUser.newPassword,
        })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.INVALID_VERIFICATION_CODE)
      expect(response.body.message).toBe('验证码错误')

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
  })
})
