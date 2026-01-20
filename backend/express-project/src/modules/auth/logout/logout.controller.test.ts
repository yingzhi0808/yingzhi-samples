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
  email: 'logout.controller.test@example.com',
  username: 'logout_controller_test',
  password: 'Password123!',
}

beforeAll(async () => {
  app = await createApp()
})

beforeEach(async () => {
  agent = supertest.agent(app)

  const hashedPassword = await hashPassword(testUser.password)
  await db
    .insert(users)
    .values({
      email: testUser.email,
      username: testUser.username,
      passwordHash: hashedPassword,
      isActive: true,
    })
    .returning({ id: users.id })

  await agent
    .post('/api/auth/login/password')
    .send({ email: testUser.email, password: testUser.password })
    .expect(200)
})

afterEach(async () => {
  await reset(db, { users })
  vi.restoreAllMocks()
})

describe('logout.controller', () => {
  describe('POST /api/auth/logout', () => {
    it('已登录用户请求时应成功退出登录', async () => {
      const logoutResponse = await agent.post('/api/auth/logout').expect(200)

      expect(logoutResponse.body.success).toBe(true)
      expect(logoutResponse.body.data).toEqual({})

      const profileResponse = await agent
        .get('/api/profile/get-current-user')
        .expect(401)
      expect(profileResponse.body.success).toBe(false)
      expect(profileResponse.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })

    it('未登录用户请求时应返回 401 UNAUTHORIZED', async () => {
      // 创建一个新的 agent，不携带 session
      const unauthenticatedAgent = supertest.agent(app)

      const response = await unauthenticatedAgent
        .post('/api/auth/logout')
        .expect(401)

      expect(response.body.success).toBe(false)
      expect(response.body.code).toBe(ErrorCode.UNAUTHORIZED)
    })
  })
})
