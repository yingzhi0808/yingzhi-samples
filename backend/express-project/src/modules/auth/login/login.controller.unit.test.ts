import type { ErrorCallback } from '@/types/common'
import type { Request, Response } from 'express'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleLogin } from './login.controller'

const mockRegenerate = vi.fn()
const mockSave = vi.fn()
const mockDestroy = vi.fn()

const mockReq = {
  session: {
    regenerate: mockRegenerate,
    save: mockSave,
    destroy: mockDestroy,
  },
  header: vi.fn().mockReturnValue('test-agent'),
  body: { email: 'test@example.com', password: '123456', code: '654321' },
} as unknown as Request
const mockRes = {
  json: vi.fn(),
  clearCookie: vi.fn(),
} as unknown as Response

afterEach(() => {
  vi.restoreAllMocks()
})

describe('login.controller unit test', () => {
  it('session.regenerate 出错时应抛出错误', async () => {
    const fakeLogin = vi.fn().mockResolvedValue({})
    const err = new Error('regenerate error')
    mockDestroy.mockImplementation((cb: ErrorCallback) => {
      cb(null)
    })
    mockRegenerate.mockImplementation((cb: ErrorCallback) => {
      cb(err)
    })

    await expect(
      handleLogin(mockReq, mockRes, fakeLogin, ['e', '123456']),
    ).rejects.toThrow(err)
    expect(mockRegenerate).toHaveBeenCalled()
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockSave).not.toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })

  it('session.save 出错时应抛出错误', async () => {
    const fakeUser = { id: 'u1', username: 'u', email: 'e', avatar: 'a' }
    const fakeLogin = vi.fn().mockResolvedValue(fakeUser)
    mockDestroy.mockImplementation((cb: ErrorCallback) => {
      cb(null)
    })
    mockRegenerate.mockImplementation((cb: ErrorCallback) => {
      cb(null)
    })
    const err = new Error('save error')
    mockSave.mockImplementation((cb: ErrorCallback) => {
      cb(err)
    })

    await expect(
      handleLogin(mockReq, mockRes, fakeLogin, ['e', '123456']),
    ).rejects.toThrow(err)
    expect(mockRegenerate).toHaveBeenCalled()
    expect(mockSave).toHaveBeenCalled()
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })

  it('登录 service 抛错时应销毁 session 并抛出原始错误', async () => {
    const loginError = new Error('login failed')
    const fakeLogin = vi.fn().mockRejectedValue(loginError)
    mockDestroy.mockImplementation((cb: ErrorCallback) => {
      cb(null)
    })

    await expect(
      handleLogin(mockReq, mockRes, fakeLogin, ['e', '123456']),
    ).rejects.toThrow(loginError)
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })

  it('登录 service 抛错且 session.destroy 也出错时应抛出 destroy 错误', async () => {
    const loginError = new Error('login failed')
    const destroyError = new Error('destroy error')
    const fakeLogin = vi.fn().mockRejectedValue(loginError)
    mockDestroy.mockImplementation((cb: ErrorCallback) => {
      cb(destroyError)
    })

    await expect(
      handleLogin(mockReq, mockRes, fakeLogin, ['e', '123456']),
    ).rejects.toThrow(destroyError)
    expect(mockDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })
})
