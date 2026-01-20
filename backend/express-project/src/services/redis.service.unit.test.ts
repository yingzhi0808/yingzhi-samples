import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { RedisService } from './redis.service'

const exitSpy = vi
  .spyOn(process, 'exit')
  .mockImplementation(() => undefined as never)

let throwErrorOnConnect = false

vi.mock('redis', async () => {
  const { EventEmitter } = await import('node:events')

  class FakeRedisClient extends EventEmitter {
    async connect() {
      if (throwErrorOnConnect) this.emit('error', new Error('模拟连接失败'))
      await Promise.resolve()
    }

    async close() {
      await Promise.resolve()
    }

    destroy() {}
  }

  return {
    createClient: vi.fn().mockImplementation(() => new FakeRedisClient()),
  }
})

afterEach(() => {
  vi.clearAllMocks()
})

afterAll(() => {
  vi.restoreAllMocks()
})

describe('redis.service unit test', () => {
  it('初始连接时触发 error 事件应抛出异常', async () => {
    throwErrorOnConnect = true

    const redisService = new RedisService()

    await expect(redisService.getClient()).rejects.toThrow('模拟连接失败')
    expect(exitSpy).not.toHaveBeenCalled()

    redisService.destroy()
  })

  it('连接建立后触发 error 事件应退出进程', async () => {
    throwErrorOnConnect = false

    const redisService = new RedisService()
    const client = await redisService.getClient()

    const fakeError = new Error('模拟连接后错误')
    client!.emit('error', fakeError)
    expect(exitSpy).toHaveBeenCalledTimes(1)
    expect(exitSpy).toHaveBeenCalledWith(1)

    redisService.destroy()
  })

  it('并发调用 getClient 应复用 connectionPromise 并只创建一次 client', async () => {
    throwErrorOnConnect = false

    const redisService = new RedisService()

    const promise1 = redisService.getClient()
    const promise2 = redisService.getClient()
    const [client1, client2] = await Promise.all([promise1, promise2])

    expect(client1).toBeDefined()
    expect(client2).toBeDefined()
    expect(client1).toBe(client2)

    const redisMock = await vi.importMock('redis')
    expect(redisMock.createClient).toHaveBeenCalledTimes(1)

    redisService.destroy()
  })
})
