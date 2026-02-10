import type { Server } from 'node:http'

import process from 'node:process'

import { createApp } from './app'
import { queryClient } from './db'
import { RedisService } from './services/redis.service'
import { logger } from './utils/logger'

// 定义服务器变量，用于关闭
let server: Server | null = null

// 处理未捕获的异常和拒绝承诺，避免应用崩溃
process.on('uncaughtException', async (error) => {
  logger.fatal({ err: error }, '未捕获的异常')
  await gracefulShutdown()
})

process.on('unhandledRejection', async (reason) => {
  logger.fatal({ err: reason }, '未处理的 Promise 拒绝')
  await gracefulShutdown()
})

// 注册信号处理函数
process.on('SIGTERM', async () => {
  await gracefulShutdown('SIGTERM')
})

// 执行主函数
void bootstrap()

/**
 * 应用程序主函数，所有初始化逻辑都在这里执行
 */
async function bootstrap() {
  if (import.meta.hot) {
    import.meta.hot.accept()
    import.meta.hot.dispose(() => {
      server?.close()
    })
  }

  await gracefulStartup()
}

/**
 * 优雅启动应用
 * 确保所有资源（数据库、HTTP 服务器等）都准备就绪后再发送 ready 信号
 */
async function gracefulStartup() {
  logger.info('开始启动应用...')

  // 1. 检查数据库连接
  logger.info('正在连接数据库...')
  try {
    await queryClient`SELECT 1`
    logger.info('数据库连接成功')
  } catch (error) {
    logger.fatal({ err: error }, '数据库连接失败')
    logger.info(`进程即将退出，退出码: ${1}`)
    process.exit(1)
  }

  // 2. 连接 Redis
  logger.info('正在连接 Redis...')
  try {
    const redisService = new RedisService()
    await redisService.getClient()
  } catch (error) {
    logger.fatal({ err: error }, 'Redis 连接失败')
    logger.info(`进程即将退出，退出码: ${1}`)
    process.exit(1)
  }

  // 3. 启动 HTTP 服务器
  logger.info('正在启动 HTTP 服务器...')
  const port = process.env.PORT
  const app = await createApp()
  await new Promise<void>((resolve) => {
    server = app.listen(port, (err) => {
      if (err) {
        logger.fatal({ err }, 'HTTP 服务器启动失败')
        logger.info(`进程即将退出，退出码: ${1}`)
        process.exit(1)
      } else {
        logger.info(`HTTP 服务器启动成功，访问地址: http://localhost:${port}`)
        resolve()
      }
    })
  })

  // 应用启动完成，记录信息并发送 ready 信号给 PM2
  process.send?.('ready')
}

/**
 * 关闭应用
 *
 * @param signal 信号名称，默认不设置
 * @returns 关闭操作是否成功
 */
async function gracefulShutdown(signal?: NodeJS.Signals) {
  // 记录开始关闭的日志
  if (signal) {
    logger.info(`接收到 ${signal} 信号，开始关闭应用...`)
  } else {
    logger.info('开始关闭应用...')
  }

  let success = true

  try {
    // 1. 首先关闭 HTTP 服务器，停止接收新请求
    logger.info('正在关闭 HTTP 服务器...')

    if (server === null) {
      logger.warn('HTTP 服务器未启动')
    } else {
      try {
        await new Promise<void>((resolve, reject) => {
          server!.closeIdleConnections()
          server!.close((err) => {
            if (err) {
              reject(err)
            } else {
              logger.info('HTTP 服务器关闭成功')
              resolve()
            }
          })
        })
      } catch (error) {
        logger.error({ err: error }, 'HTTP 服务器关闭失败')
        success = false
      }
    }

    // 2. 关闭数据库连接
    logger.info('正在关闭数据库连接...')

    try {
      await queryClient.end()
      logger.info('数据库连接关闭成功')
    } catch (error) {
      logger.error({ err: error }, '数据库连接关闭失败')
      success = false
    }

    // 3. 关闭 Redis 连接
    logger.info('正在关闭 Redis 连接...')
    try {
      const redisService = new RedisService()
      await redisService.close()
    } catch (error) {
      logger.error({ err: error }, 'Redis 连接关闭失败')
      success = false
    }

    if (success) {
      logger.info('所有资源关闭成功，应用退出准备就绪')
    } else {
      logger.warn('部分资源关闭失败，应用可能未完全清理干净')
    }

    const exitCode = signal ? (success ? 0 : 1) : 1
    logger.info(`进程即将退出，退出码: ${exitCode}`)
    process.exit(exitCode)
  } catch (error) {
    logger.fatal({ err: error }, '应用关闭过程中发生未预期错误')
    logger.info(`进程即将退出，退出码: ${1}`)
    process.exit(1)
  }
}
