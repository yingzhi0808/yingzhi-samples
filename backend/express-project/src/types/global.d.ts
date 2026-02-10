import type { InferSelectModel } from 'drizzle-orm'
import type { Level } from 'pino'

import type { users } from '@/db/schema'

import 'express-session'

export {}

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test'
      PORT: string
      LOG_LEVEL: Level
      SESSION_SECRET: string
      DATABASE_URL: string
      REDIS_URL: string
    }
  }

  namespace Express {
    interface Request {
      id: string
      user: InferSelectModel<typeof users>
    }

    interface Locals {
      body: unknown
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    userId: string
    ipAddress: string
    userAgent: string
  }
}

declare module 'pino-std-serializers' {
  interface SerializedRequest {
    [key: string]: any
  }
}
