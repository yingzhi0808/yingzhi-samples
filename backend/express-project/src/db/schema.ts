import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

import { timestamps } from './helpers'

/**
 * 用户表
 * 存储用户信息、认证凭证和状态
 */
export const users = pgTable('users', {
  // 用户唯一标识符，使用 UUID
  id: uuid().primaryKey().defaultRandom(),
  // 用户名，唯一且不能为空
  username: text().unique().notNull(),
  // 邮箱地址，唯一且不能为空
  email: text().unique().notNull(),
  // 存储哈希后的密码 (Argon2id)
  passwordHash: text().notNull(),
  // 用户头像URL，可选
  avatar: text(),
  // 账户是否启用，用于软删除或禁用，默认为 true
  isActive: boolean().default(true).notNull(),
  // 上次登录时间
  lastLoginAt: timestamp({ withTimezone: true }),
  // 上次登录使用的User Agent
  lastLoginUserAgent: text(),
  ...timestamps,
})

/**
 * 验证码用途
 */
export const verificationPurposeEnum = pgEnum('verification_purpose', [
  'register',
  'login',
  'resetPassword',
  'deleteAccount',
])

/**
 * 账户锁定类型
 */
export const accountLockTypeEnum = pgEnum('account_lock_type', [
  'passwordLogin',
  'emailVerificationLogin',
  'emailVerificationResetPassword',
  'emailVerificationDeleteAccount',
])

/**
 * 邮箱验证码表
 * 存储发送给用户邮箱的验证码
 */
export const emailVerificationCodes = pgTable('email_verification_codes', {
  id: uuid().primaryKey().defaultRandom(),
  // 邮箱地址
  email: text().notNull(),
  // 验证码
  code: text().notNull(),
  // 验证码过期时间
  expiresAt: timestamp({ withTimezone: true }).notNull(),
  // 验证码是否已使用
  isUsed: boolean().default(false).notNull(),
  // 验证码使用目的：注册、登录等
  purpose: verificationPurposeEnum().notNull(),
  ...timestamps,
})

/**
 * 账户锁定表
 * 统一存储所有类型的账户锁定信息
 */
export const accountLocks = pgTable(
  'account_locks',
  {
    // 关联的用户 ID
    userId: uuid()
      .references(() => users.id, { onDelete: 'cascade' }) // 确保用户删除时，相关锁定记录也被删除
      .notNull(),
    // 锁定类型：密码登录、邮件验证码登录等
    lockType: accountLockTypeEnum().notNull(),
    // 当前连续失败尝试次数
    failedAttempts: integer().default(0).notNull(),
    // 账户锁定截止时间，NULL 表示未锁定
    lockedUntil: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.lockType] })],
)
