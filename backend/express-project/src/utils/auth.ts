import crypto from 'node:crypto'
import argon2 from 'argon2'

/**
 * 使用Argon2id算法对密码进行哈希处理
 *
 * @param password 用户原始密码
 */
export async function hashPassword(password: string) {
  // 使用argon2id算法，这是目前推荐用于密码哈希的算法
  // 内存成本: 64MB, 时间成本: 3轮, 并行度: 1
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 2 ** 16,
    timeCost: 3,
    parallelism: 1,
  })
}

/**
 * 验证密码是否匹配哈希值
 *
 * @param hashedPassword 存储的哈希密码
 * @param plainPassword 用户输入的原始密码
 */
export async function verifyPassword(
  hashedPassword: string,
  plainPassword: string,
) {
  return argon2.verify(hashedPassword, plainPassword)
}

/**
 * 生成安全的会话ID
 */
export function generateSessionId() {
  // 使用密码学安全的随机数生成器
  return crypto.randomBytes(32).toString('hex')
}

/**
 * 生成随机验证码
 *
 * @param length 验证码长度
 */
export function generateVerificationCode(length = 6) {
  // 使用密码学安全的随机数生成器
  return Array.from({ length }, () => crypto.randomInt(0, 10)).join('')
}
