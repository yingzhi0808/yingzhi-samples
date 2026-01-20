import process from 'node:process'
import { RedisStore } from 'connect-redis'
import cookieParser from 'cookie-parser'
import express from 'express'
import session from 'express-session'
import {
  SESSION_EXPIRATION_TIME,
  SESSION_ID_COOKIE_NAME,
} from './config/constants'
import { errorHandler } from './middlewares/errorHandler.middleware'
import { httpLogger } from './middlewares/logger.middleware'
import { wrapResponse } from './middlewares/response.middleware'
import router from './router'
import { RedisService } from './services/redis.service'

export async function createApp() {
  const app = express()

  const redisService = new RedisService()
  const redisClient = await redisService.getClient()
  const redisStore = new RedisStore({ client: redisClient, prefix: 'session:' })

  app.enable('trust proxy')
  app.disable('x-powered-by')

  app.use(httpLogger())
  app.use(cookieParser(process.env.COOKIE_SECRET))
  app.use(
    session({
      name: SESSION_ID_COOKIE_NAME,
      secret: process.env.SESSION_SECRET,
      rolling: true,
      saveUninitialized: false,
      resave: false,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_EXPIRATION_TIME,
      },
      store: redisStore,
    }),
  )
  app.use(express.json())
  app.use(wrapResponse())
  app.use(router)

  app.get('/api/v1/ping', (_req, res) => {
    res.status(200).json({ message: 'pong' })
  })

  app.use(errorHandler())

  return app
}
