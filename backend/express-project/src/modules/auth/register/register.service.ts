import { db } from '@/db'
import { users } from '@/db/schema'
import { verifyCode } from '@/modules/verification/verification.service'
import { hashPassword } from '@/utils/auth'

/**
 * 用户注册，验证验证码并完成注册
 *
 * @param email 邮箱地址
 * @param password 密码
 * @param code 验证码
 */
export async function register(email: string, password: string, code: string) {
  // 验证验证码 (verifyCode 内部已处理非注册场景的锁定，注册场景不锁定)
  await verifyCode(email, code, 'register')

  // 哈希密码
  const passwordHash = await hashPassword(password)

  // 生成用户名
  const baseUsername = email.split('@')[0]
  const randomSuffix =
    Date.now().toString(36) + Math.random().toString(36).substring(2, 5)
  const username = `${baseUsername}_${randomSuffix}`

  // 创建新用户
  const [newUser] = await db
    .insert(users)
    .values({
      email,
      username,
      passwordHash,
    })
    .returning({ id: users.id })

  return newUser
}
