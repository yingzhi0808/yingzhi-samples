import type { PgDatabase } from 'drizzle-orm/pg-core'
import { createRequire } from 'node:module'
import * as schema from '@/db/schema'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { vi } from 'vitest'

const require = createRequire(import.meta.url)

export default function setup() {
  vi.mock('@/db', async () => {
    const queryClient = new PGlite()
    const db = drizzle(queryClient, { schema })

    const { pushSchema } =
      require('drizzle-kit/api') as typeof import('drizzle-kit/api')
    const { apply } = await pushSchema(schema, db as unknown as PgDatabase<any>)
    await apply()

    return { db, queryClient }
  })
}
