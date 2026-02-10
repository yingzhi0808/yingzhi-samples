import { Router } from 'express'

import account from './modules/account/account.controller'
import auth from './modules/auth/auth.controller'
import profile from './modules/profile/profile.controller'
import verification from './modules/verification/verification.controller'

const router = Router()

router.use('/api/auth', auth)
router.use('/api/profile', profile)
router.use('/api/account', account)
router.use('/api/verification', verification)

export default router
