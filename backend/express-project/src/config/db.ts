import type { DrizzleConfig } from 'drizzle-orm/utils'
import type { Options } from 'postgres'

import process from 'node:process'

export const postgresConfig: Options<any> & { url: string } = {
  url: process.env.DATABASE_URL,
  idle_timeout: 20,
  max: 20,
}

export const drizzleConfig: DrizzleConfig = {
  casing: 'snake_case',
}
