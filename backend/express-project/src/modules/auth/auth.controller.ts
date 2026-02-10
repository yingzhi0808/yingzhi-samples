import { Router } from 'express'

import loginRouter from './login/login.controller'
import logoutRouter from './logout/logout.controller'
import passwordRouter from './password/password.controller'
import registerRouter from './register/register.controller'

const authRouter = Router()

authRouter.use(loginRouter)
authRouter.use(logoutRouter)
authRouter.use(registerRouter)
authRouter.use(passwordRouter)

export default authRouter
