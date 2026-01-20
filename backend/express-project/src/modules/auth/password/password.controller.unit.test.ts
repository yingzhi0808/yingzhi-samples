import type { ErrorCallback } from '@/types/common'
import type { Response } from 'express'
import type { ResetPasswordRequest } from './password.controller'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleResetPassword } from './password.controller'
import * as passwordService from './password.service'

vi.mock('./password.service')

const mockSessionDestroy = vi.fn()

const mockReq = {
  session: {
    destroy: mockSessionDestroy,
  },
  body: {
    email: 'test@example.com',
    code: '123456',
    newPassword: 'newpass123',
  },
} as unknown as ResetPasswordRequest
const mockRes = {
  json: vi.fn(),
  clearCookie: vi.fn(),
} as unknown as Response

afterEach(() => {
  vi.restoreAllMocks()
})

describe('password.controller unit test', () => {
  it('成功重置密码并销毁 session 时应调用 res.json', async () => {
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(null)
    })

    await handleResetPassword(mockReq, mockRes)

    expect(passwordService.resetPassword).toHaveBeenCalledWith(
      mockReq.body.email,
      mockReq.body.code,
      mockReq.body.newPassword,
    )
    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).toHaveBeenCalledWith({})
  })

  it('当 session.destroy 回调函数出错时应抛出错误', async () => {
    const destroyError = new Error('销毁 session 失败')
    mockSessionDestroy.mockImplementation((callback: ErrorCallback) => {
      callback(destroyError)
    })

    await expect(handleResetPassword(mockReq, mockRes)).rejects.toThrow(
      destroyError,
    )

    expect(passwordService.resetPassword).toHaveBeenCalledWith(
      mockReq.body.email,
      mockReq.body.code,
      mockReq.body.newPassword,
    )
    expect(mockSessionDestroy).toHaveBeenCalled()
    expect(mockRes.json).not.toHaveBeenCalled()
  })
})
