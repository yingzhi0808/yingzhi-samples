import type { Request, Response } from 'express'
import { zodValidation } from '@/middlewares/zod-validation.middleware'
import { destroySession, regenerateSession, saveSession } from '@/utils/session'
import { Router } from 'express'
import { loginWithCode, loginWithPassword } from './login.service'
import { passwordLoginSchema, verifyCodeLoginSchema } from './login.validator'

const loginRouter = Router()

/**
 * 使用验证码登录
 */
loginRouter.post('/code', zodValidation({ body: verifyCodeLoginSchema }))

/**
 * 使用密码登录
 */
loginRouter.post(
  '/login/password',
  zodValidation({ body: passwordLoginSchema }),
  async (req, res) =>
    handleLogin(req, res, loginWithPassword, [
      req.body.email,
      req.body.password,
    ]),
)

/**
 * 处理登录并设置会话
 */
export async function handleLogin<
  T extends typeof loginWithCode | typeof loginWithPassword,
>(req: Request, res: Response, loginFn: T, credentials: Parameters<T>) {
  const userAgent = req.header('User-Agent')

  try {
    const user =
      loginFn === loginWithCode
        ? await loginFn(credentials[0], credentials[1], userAgent)
        : await loginFn(credentials[0], credentials[1], userAgent)

    await regenerateSession(req.session)

    req.session.userId = user.id
    req.session.ipAddress = req.ip
    req.session.userAgent = userAgent

    await saveSession(req.session)

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
    })
  } catch (error) {
    await destroySession(req, res)
    throw error
  }
}

export default loginRouter
