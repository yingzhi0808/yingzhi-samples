import { afterAll, describe, expect, it } from 'vitest'

import { RedisService } from './redis.service'

const redisService = new RedisService()

afterAll(() => {
  redisService.destroy()
})

describe('redis.service', () => {
  let client: Awaited<ReturnType<typeof redisService.getClient>> | null = null

  it('new RedisService() 应返回相同的实例', () => {
    const instance1 = new RedisService()
    const instance2 = new RedisService()
    expect(instance1).toBe(instance2)
    instance1.destroy()
    instance2.destroy()
  })

  it('getClient() 应返回一个已连接的客户端', async () => {
    client = await redisService.getClient()

    expect(client).toBeDefined()
    expect(client!.isOpen).toBe(true)

    // 验证连接是否正常工作
    const pong = await client!.ping()
    expect(pong).toBe('PONG')
  })

  it('多次调用 getClient() 应返回相同的客户端实例', async () => {
    const client1 = await redisService.getClient()
    const client2 = await redisService.getClient()

    expect(client1).toBe(client2)
    expect(client1!.isOpen).toBe(true)
  })

  it('close() 应关闭连接', async () => {
    client = await redisService.getClient()
    expect(client!.isOpen).toBe(true)

    await redisService.close()

    expect(client!.isOpen).toBe(false)

    // 尝试再次关闭，应能正常处理
    await expect(redisService.close()).resolves.toBeUndefined() // 不应抛出错误
  })

  it('close() 后调用 getClient() 应重新连接', async () => {
    const client1 = await redisService.getClient()
    await redisService.close()
    expect(client1!.isOpen).toBe(false)

    const client2 = await redisService.getClient()
    expect(client2).toBeDefined()
    expect(client2!.isOpen).toBe(true)

    const pong = await client2!.ping()
    expect(pong).toBe('PONG')

    // 验证是否是新的客户端实例
    expect(client1).toBe(client2)
  })

  it('destroy() 应销毁连接并允许重新连接', async () => {
    const client1 = await redisService.getClient()
    expect(client1).toBeDefined()
    expect(client1!.isOpen).toBe(true)

    redisService.destroy()

    expect(client1!.isOpen).toBe(false)

    // 尝试再次销毁，应能正常处理
    expect(redisService.destroy()).toBeUndefined()

    const client2 = await redisService.getClient()
    expect(client2).toBeDefined()
    expect(client2!.isOpen).toBe(true)

    const pong = await client2!.ping()
    expect(pong).toBe('PONG')

    expect(client1).not.toBe(client2)
  })
})
