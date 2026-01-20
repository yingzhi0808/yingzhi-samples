import type { Express } from 'express'
import { createApp } from '@/app'
import { ErrorCode } from '@/config/error'
import { db } from '@/db'
import { users } from '@/db/schema'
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

let app: Express
let agent: ReturnType<typeof supertest.agent>

const testUser = {
  id: '',
  email: 'profile.test@example.com',
  username: 'profile_test_user',
  password: 'Str0ngP@ssw0rd!',
  avatar: null,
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
  await reset(db, { users })
  vi.restoreAllMocks()
})

describe('profile', () => {
  describe('GET /api/profile/get-current-user - 获取当前用户信息', () => {
    it('未登录用户请求应返回 401', async () => {
      // 使用新的 supertest 实例发送请求，不带 session
      const response = await supertest(app)
        .get('/api/profile/get-current-user')
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })

    it('已登录用户请求应返回用户信息', async () => {
      // 使用 agent 发送请求 (已登录)
      const response = await agent
        .get('/api/profile/get-current-user')
        .expect(200)

      expect(response.body.success).toBe(true)

      expect(response.body.data).toEqual({
        id: testUser.id,
        username: testUser.username,
        email: testUser.email,
        avatar: testUser.avatar,
      })
    })
  })
})
