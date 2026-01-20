import type { NextFunction, Request, Response } from 'express'
import process from 'node:process'
import { AppError, ErrorCode } from '../config/error'
import { logger } from '../utils/logger'

const showErrorDetail = process.env.NODE_ENV !== 'production'

/**
 * 错误处理中间件
 */
export function errorHandler() {
  return (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err)

    // 处理应用程序自定义错误
    if (err instanceof AppError) {
      res.status(err.status).json({
        success: false,
        code: err.code,
        message: err.message,
        error: showErrorDetail ? err.cause : undefined,
      })
    } else {
      // 记录未处理的服务器错误
      logger.error({ err, req: { id: req.id } }, '未处理的服务器错误')

      // https://github.com/pinojs/pino-http/issues/348
      res.err = err

      res.status(500).json({
        success: false,
        code: ErrorCode.SERVER_ERROR,
        message: '服务器错误，请稍后再试',
        error:
          // 生产环境下不暴露错误详情
          showErrorDetail
            ? err instanceof Error
              ? err.stack
              : err
            : undefined,
      })
    }
  }
}
