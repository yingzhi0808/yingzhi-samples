import type { ErrorCallback } from '@/types/common'
import type { Response } from 'express'
import type { DeleteAccountRequest } from './account.controller'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleDeleteAccount } from './account.controller'
import * as accountService from './account.service'

vi.mock('./account.service')

const mockSessionDestroy = vi.fn()

const mockReq = {
  session: {
    userId: 'test-user-id-123',
    destroy: mockSessionDestroy,
  },
  body: { email: 'test@example.com', code: '123456' },
} as unknown as DeleteAccountRequest
const mockRes = {
  json: vi.fn(),
  clearCookie: vi.fn(),
} as unknown as Response

afterEach(() => {
  vi.restoreAllMocks()
})

describe('account.controller unit test', () => {
  it('成功删除账号并销毁 session 时应调用 res.json', async () => {
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(null)
    })

    await handleDeleteAccount(mockReq, mockRes)

    expect(accountService.deleteAccount).toHaveBeenCalledWith(
      mockReq.session.userId,
      mockReq.body.email,
      mockReq.body.code,
    )
    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).toHaveBeenCalledWith({})
  })

  it('当 session.destroy 回调函数出错时应抛出错误', async () => {
    const destroyError = new Error('销毁 session 失败')
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(destroyError)
    })

    await expect(handleDeleteAccount(mockReq, mockRes)).rejects.toThrow(
      destroyError,
    )

    expect(accountService.deleteAccount).toHaveBeenCalledWith(
      mockReq.session.userId,
      mockReq.body.email,
      mockReq.body.code,
    )
    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })
})
