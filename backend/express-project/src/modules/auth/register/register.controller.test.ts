import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { eq } from 'drizzle-orm'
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
  email: 'register.controller.test@example.com',
  password: 'Password123!',
}

beforeAll(async () => {
  app = await createApp()
})

beforeEach(async () => {
  agent = supertest.agent(app)
})

afterEach(async () => {
  await reset(db, { users, emailVerificationCodes, accountLocks })
  vi.restoreAllMocks()
})

describe('register.controller', () => {
  describe('POST /api/auth/register', () => {
    it('提供有效邮箱、密码和验证码时应成功注册', async () => {
      const validCode = await sendVerificationCode(testUser.email, 'register')

      const response = await agent
        .post('/api/auth/register')
        .send({ ...testUser, code: validCode })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toHaveProperty('id')
      expect(typeof response.body.data.id).toBe('string')
      const newUserId = response.body.data.id as string

      const dbUser = await db.query.users.findFirst({
        where: eq(users.id, newUserId),
      })
      expect(dbUser?.email).toBe(testUser.email)
      expect(dbUser?.isActive).toBe(true)
      expect(dbUser?.username).toBeDefined()

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: eq(emailVerificationCodes.code, validCode),
      })
      expect(dbCode?.isUsed).toBe(true)

      // 验证注册后没有自动登录 (没有 session cookie)
      expect(response.headers['set-cookie']).toBeUndefined()
    })

    it('提供无效验证码时应返回 400 INVALID_VERIFICATION_CODE', async () => {
      await sendVerificationCode(testUser.email, 'register')
      const invalidCode = '000000'

      const response = await agent
        .post('/api/auth/register')
        .send({ ...testUser, code: invalidCode })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.INVALID_VERIFICATION_CODE)

      // 验证没有创建用户
      const dbUser = await db.query.users.findFirst({
        where: eq(users.email, testUser.email),
      })
      expect(dbUser).toBeUndefined()
    })
  })
})
