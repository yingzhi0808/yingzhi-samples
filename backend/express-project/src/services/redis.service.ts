import process from 'node:process'
import { createClient } from 'redis'

import { redisConfig } from '@/config/redis'
import { logger } from '@/utils/logger'

export class RedisService {
  private static instance: RedisService | null = null
  private client: ReturnType<typeof createClient> | null = null
  private connectionPromise: Promise<typeof this.client> | null = null

  constructor() {
    if (RedisService.instance) return RedisService.instance
    RedisService.instance = this
  }

  public async getClient() {
    if (this.client) {
      if (!this.client.isOpen) {
        await this.client.connect()
        logger.info('Redis 连接成功')
      }
      return this.client
    }

    if (this.connectionPromise) return this.connectionPromise

    const connectOperation = async () => {
      const client = createClient(redisConfig)

      client.on('error', (err: Error) => {
        if (this.client) {
          logger.fatal({ err }, 'Redis 连接意外关闭')
          logger.info(`进程即将退出，退出码: ${1}`)
          // TODO: 生产环境应该使用连接池，而不是直接退出
          process.exit(1)
        } else {
          this.client = null
          this.connectionPromise = null
          throw err
        }
      })

      await client.connect()
      logger.info('Redis 连接成功')
      this.client = client
      return this.client
    }

    this.connectionPromise = connectOperation()
    return this.connectionPromise
  }

  public async close() {
    if (this.client && this.client.isOpen) {
      await this.client.close()
      logger.info('Redis 连接关闭成功')
    } else {
      logger.warn('Redis 连接未启动')
    }
    this.connectionPromise = null
  }

  public destroy() {
    if (this.client) {
      this.client.destroy()
      logger.info('Redis 连接销毁成功')
    } else {
      logger.warn('Redis 连接未启动')
    }
    this.client = null
    this.connectionPromise = null
  }
}
