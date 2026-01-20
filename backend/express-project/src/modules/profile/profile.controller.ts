import { requireAuth } from '@/middlewares/auth.middleware'
import { Router } from 'express'
import { pick } from 'radashi'

const profileRouter = Router()

/**
 * 获取当前用户信息
 */
profileRouter.get('/get-current-user', requireAuth, async (req, res) => {
  const user = req.user

  res.json(pick(user, ['id', 'username', 'email', 'avatar']))
})

export default profileRouter
