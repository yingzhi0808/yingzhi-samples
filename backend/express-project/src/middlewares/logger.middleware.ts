import type { Request, Response } from 'express'
import type { StdSerializedResults } from 'pino-http'
import pinoHttp from 'pino-http'
import { isNullish } from 'radashi'
import { logger } from '../utils/logger'

// TODO: 测试文件上传的日志消息体
// TODO: 考虑自己实现HTTP日志记录中间件

export function httpLogger() {
  return pinoHttp({
    logger,
    genReqId: (req, res) => {
      const headerName = 'x-request-id'
      let requestId = req.headers[headerName]

      if (isNullish(requestId)) {
        requestId = crypto.randomUUID()
      }

      res.setHeader(headerName, requestId)
      return requestId
    },
    customSuccessMessage: (req, res) =>
      `${req.method} ${req.url} ${res.statusCode}`,
    customErrorMessage: (req, res) =>
      `${req.method} ${req.url} ${res.statusCode}`,
    customProps: (req: Request) => ({
      userId: req.session?.userId,
    }),
    serializers: {
      req(req: StdSerializedResults['req']) {
        const raw = req.raw as Request
        return {
          ...req,
          body: raw.body as unknown,
        }
      },
      res: (res: StdSerializedResults['res']) => {
        const raw = res.raw as Response
        return {
          ...res,
          body: raw.locals.body,
        }
      },
    },
  })
}
