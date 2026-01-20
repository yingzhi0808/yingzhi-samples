import process from 'node:process'
import { defineConfig } from 'drizzle-kit'

process.loadEnvFile('./.env.development')

export default defineConfig({
  // 生成的迁移文件输出目录
  out: './src/db/migrations',
  // 数据库模式定义文件路径
  schema: './src/db/schema.ts',
  // 指定使用的数据库类型（支持postgresql/mysql等）
  dialect: 'postgresql',
  // 数据库连接配置
  dbCredentials: {
    // 从环境变量获取数据库连接字符串（需在.env文件中配置DATABASE_URL）
    url: process.env.DATABASE_URL,
  },
  casing: 'snake_case',
})
