import type { Request, Response } from 'express'

import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ErrorCallback } from '@/types/common'

import { handleLogout } from './logout.controller'

const mockSessionDestroy = vi.fn()

const mockReq = {
  session: {
    destroy: mockSessionDestroy,
  },
} as unknown as Request
const mockRes = {
  json: vi.fn(),
  clearCookie: vi.fn(),
} as unknown as Response

afterEach(() => {
  vi.restoreAllMocks()
})

describe('logout.controller unit test', () => {
  it('成功销毁 session 时应调用 res.json', async () => {
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(null)
    })

    await handleLogout(mockReq, mockRes)

    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).toHaveBeenCalledWith({})
  })

  it('当 session.destroy 回调函数出错时应抛出错误', async () => {
    const destroyError = new Error('销毁 session 失败')
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(destroyError)
    })

    await expect(handleLogout(mockReq, mockRes)).rejects.toThrow(destroyError)

    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })
})
