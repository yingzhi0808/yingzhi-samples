import type { NextFunction, Request, Response } from 'express'
import { isPlainObject } from 'radashi'

/**
 * 响应包装中间件
 * 将响应体包装成标准格式
 */
export function wrapResponse() {
  return (_req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json

    res.json = (body: unknown) => {
      res.locals.body = body
      // 如果响应头已发送，则无法修改，直接调用原始方法
      if (res.headersSent) return originalJson.call(res, body)

      let finalBody = body
      const isSuccess = res.statusCode >= 200 && res.statusCode < 300

      // 仅包装成功的、且尚未被包装的响应
      if (
        isSuccess &&
        !(isPlainObject(body) && 'success' in body && 'code' in body)
      ) {
        finalBody = {
          success: true,
          code: 0,
          message: '请求成功',
          data: body,
        }
      }

      return originalJson.call(res, finalBody)
    }

    next()
  }
}
