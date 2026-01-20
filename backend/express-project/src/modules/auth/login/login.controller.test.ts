import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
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
  email: 'login.controller.test@example.com',
  username: 'login_controller_test',
  password: 'Password123!',
  avatar: 'avatar.png',
}

const passwordLoginPayload = {
  email: testUser.email,
  password: testUser.password,
}

beforeAll(async () => {
  app = await createApp()
})

beforeEach(async () => {
  agent = supertest.agent(app)

  const hashedPassword = await hashPassword(testUser.password)
  const [createdUser] = await db
    .insert(users)
    .values({
      email: testUser.email,
      username: testUser.username,
      passwordHash: hashedPassword,
      avatar: testUser.avatar,
      isActive: true,
    })
    .returning({ id: users.id })
  testUser.id = createdUser.id
})

afterEach(async () => {
  await reset(db, { users, emailVerificationCodes, accountLocks })
  vi.restoreAllMocks()
})

describe('login.controller', () => {
  describe('POST /api/auth/login/code - 使用验证码登录', () => {
    it('提供有效验证码时应成功登录', async () => {
      const validCode = await sendVerificationCode(testUser.email, 'login')

      const response = await agent
        .post('/api/auth/login/code')
        .send({ email: testUser.email, code: validCode })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual({
        id: testUser.id,
        username: testUser.username,
        email: testUser.email,
        avatar: testUser.avatar,
      })

      expect(response.headers['set-cookie']).toBeDefined()
    })

    it('提供无效验证码时应返回 400 INVALID_VERIFICATION_CODE', async () => {
      await sendVerificationCode(testUser.email, 'login')
      const invalidCode = '000000'

      const response = await agent
        .post('/api/auth/login/code')
        .send({ email: testUser.email, code: invalidCode })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.INVALID_VERIFICATION_CODE)
      expect(response.body.message).toBe('验证码错误')
    })
  })

  describe('POST /api/auth/login/password - 使用密码登录', () => {
    it('提供有效密码时应成功登录', async () => {
      const response = await agent
        .post('/api/auth/login/password')
        .send(passwordLoginPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual({
        id: testUser.id,
        username: testUser.username,
        email: testUser.email,
        avatar: testUser.avatar,
      })
      expect(response.headers['set-cookie']).toBeDefined()
    })

    it('提供无效密码时应返回 400 INVALID_CREDENTIALS', async () => {
      const response = await agent
        .post('/api/auth/login/password')
        .send({ ...passwordLoginPayload, password: 'wrongPassword' })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.INVALID_CREDENTIALS)
      expect(response.body.message).toBe('邮箱或密码错误')
    })
  })
})
