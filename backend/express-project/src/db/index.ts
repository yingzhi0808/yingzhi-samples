import { drizzleConfig, postgresConfig } from '@/config/db'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const queryClient = postgres(postgresConfig.url, postgresConfig)
const db = drizzle(queryClient, { ...drizzleConfig, schema })

export { db, queryClient }
