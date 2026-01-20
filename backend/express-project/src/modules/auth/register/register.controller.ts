import { zodValidation } from '@/middlewares/zod-validation.middleware'
import { Router } from 'express'
import { register } from './register.service'
import { registerSchema } from './register.validator'

const registerRouter = Router()

/**
 * 用户注册
 * 验证验证码并完成注册
 */
registerRouter.post(
  '/register',
  zodValidation({ body: registerSchema }),
  async (req, res) => {
    const { email, password, code } = req.body
    const result = await register(email, password, code)
    res.json(result)
  },
)

export default registerRouter
