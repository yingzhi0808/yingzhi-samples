import { describe, expect, it } from 'vitest'

import {
  generateSessionId,
  generateVerificationCode,
  hashPassword,
  verifyPassword,
} from '@/utils/auth'

describe('src/utils/auth', () => {
  describe('hashPassword', () => {
    it('应该返回一个哈希字符串', async () => {
      const password = 'test123'
      const hash = await hashPassword(password)

      expect(typeof hash).toBe('string')
      expect(hash).not.toBe(password)
      expect(hash.length).toBeGreaterThan(0)
    })
  })

  describe('verifyPassword', () => {
    it('应该验证密码是否匹配', async () => {
      const password = 'correct-password'
      const hash = await hashPassword(password)
      const validResult = await verifyPassword(hash, password)
      const invalidResult = await verifyPassword(hash, 'wrong-password')

      expect(validResult).toBe(true)
      expect(invalidResult).toBe(false)
    })
  })

  describe('generateSessionId', () => {
    it('应该生成有效的会话ID', () => {
      const sessionId = generateSessionId()

      expect(typeof sessionId).toBe('string')
      expect(sessionId.length).toBe(64)
      expect(sessionId).toMatch(/^[0-9a-f]+$/)
    })
  })

  describe('generateVerificationCode', () => {
    it('应该生成指定长度的数字验证码', () => {
      const defaultCode = generateVerificationCode()
      const customCode = generateVerificationCode(8)

      expect(typeof defaultCode).toBe('string')
      expect(defaultCode.length).toBe(6) // 默认长度
      expect(defaultCode).toMatch(/^\d+$/)

      expect(customCode.length).toBe(8) // 自定义长度
      expect(customCode).toMatch(/^\d+$/)
    })
  })
})
