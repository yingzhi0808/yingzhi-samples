import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import { sendVerificationCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'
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
  id: '',
  email: 'account.test@example.com',
  username: 'account_test_user',
  password: 'Str0ngP@ssw0rd!',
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
      isActive: true,
    })
    .returning({ id: users.id })
  testUser.id = createdUser.id

  await agent
    .post('/api/auth/login/password')
    .send({ email: testUser.email, password: testUser.password })
    .expect(200)
})

afterEach(async () => {
  await reset(db, { users, emailVerificationCodes, accountLocks })
  vi.restoreAllMocks()
})

describe('account.controller', () => {
  describe('DELETE /api/account/delete-account - 注销账号', () => {
    it('未登录用户请求应返回 401', async () => {
      const unauthenticatedAgent = supertest.agent(app)
      const validCode = await sendVerificationCode(
        testUser.email,
        'deleteAccount',
      )
      const response = await unauthenticatedAgent
        .delete('/api/account/delete-account')
        .send({ email: testUser.email, code: validCode })
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })

    it('使用无效验证码时应返回 400 INVALID_VERIFICATION_CODE', async () => {
      await sendVerificationCode(testUser.email, 'deleteAccount')

      const invalidCode = '000000'
      const response = await agent
        .delete('/api/account/delete-account')
        .send({ email: testUser.email, code: invalidCode })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.INVALID_VERIFICATION_CODE)
      expect(response.body.message).toBe('验证码错误')

      const user = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(user?.isActive).toBe(true)
      expect(user?.email).toBe(testUser.email)
    })

    it('成功注销账号时应返回 200 并销毁 session', async () => {
      const validCode = await sendVerificationCode(
        testUser.email,
        'deleteAccount',
      )

      const deleteResponse = await agent
        .delete('/api/account/delete-account')
        .send({ email: testUser.email, code: validCode })
        .expect(200)

      expect(deleteResponse.body.success).toBe(true)
      expect(deleteResponse.body.data).toEqual({})

      const user = await db.query.users.findFirst({
        where: eq(users.id, testUser.id),
      })
      expect(user?.isActive).toBe(false)
      expect(user?.email).toBe(`inactive_${testUser.email}`)
      expect(user?.username).toBe(`inactive_${testUser.username}`)

      // 尝试访问需要登录的接口，验证 session 是否已销毁
      const profileResponse = await agent
        .get('/api/profile/get-current-user')
        .expect(401)
      expect(profileResponse.body.success).toBe(false)
      expect(profileResponse.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })
  })
})
