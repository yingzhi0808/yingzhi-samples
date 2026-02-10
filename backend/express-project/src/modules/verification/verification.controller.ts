import { Router } from 'express'

import { zodValidation } from '@/middlewares/zod-validation.middleware'

import { sendVerificationCode } from './verification.service' // Updated import path
import { sendVerificationCodeSchema } from './verification.validator' // Updated import path

const verificationRouter = Router()

/**
 * 发送验证码
 */
verificationRouter.post(
  '/send-code',
  zodValidation({ body: sendVerificationCodeSchema }),
  async (req, res) => {
    const { email, purpose } = req.body
    await sendVerificationCode(email, purpose)
    res.json({})
  },
)

export default verificationRouter
