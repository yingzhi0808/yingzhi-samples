import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { hashPassword } from '@/utils/auth'
import dayjs from 'dayjs'
import { and, desc, eq } from 'drizzle-orm'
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
  email: 'verification.test@example.com',
  username: 'verification_test_user',
  password: 'Str0ngP@ssw0rd!',
}

const registerPayload = {
  email: testUser.email,
  purpose: 'register',
}

const loginPayload = {
  email: testUser.email,
  purpose: 'login',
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

describe('verification.controller', () => {
  describe('POST /api/verification/send-code - 发送验证码', () => {
    it('登录用途 - 成功发送验证码时返回 200', async () => {
      // 登录用途不检查邮箱是否注册，即使邮箱不存在也应成功
      const response = await agent
        .post('/api/verification/send-code')
        .send(loginPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual({})

      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, loginPayload.email),
          eq(emailVerificationCodes.purpose, 'login'),
        ),
        orderBy: [desc(emailVerificationCodes.createdAt)],
      })
      expect(dbCode).toBeDefined()
    })

    it('注册用途 - 成功发送验证码时返回 200', async () => {
      const response = await agent
        .post('/api/verification/send-code')
        .send(registerPayload)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.data).toEqual({})

      // 验证数据库中已创建验证码记录
      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, registerPayload.email),
          eq(emailVerificationCodes.purpose, 'register'),
        ),
        orderBy: [desc(emailVerificationCodes.createdAt)],
      })
      expect(dbCode?.isUsed).toBe(false)
      expect(dayjs(dbCode?.expiresAt).isAfter(dayjs())).toBe(true)
    })

    it('注册用途 - 邮箱已注册时应返回 400 EMAIL_TAKEN', async () => {
      const hashedPassword = await hashPassword(testUser.password)
      await db.insert(users).values({
        email: registerPayload.email,
        username: testUser.username,
        passwordHash: hashedPassword,
        isActive: true,
      })

      const response = await agent
        .post('/api/verification/send-code')
        .send(registerPayload)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.EMAIL_TAKEN)
      expect(response.body.message).toBe('邮箱已被注册')

      // 验证数据库中没有为该 purpose 创建新的验证码记录
      const dbCode = await db.query.emailVerificationCodes.findFirst({
        where: and(
          eq(emailVerificationCodes.email, registerPayload.email),
          eq(emailVerificationCodes.purpose, 'register'),
        ),
      })
      expect(dbCode).toBeUndefined()
    })
  })
})
