import type { z } from 'zod'
import type {
  accountLockTypeEnumSchema,
  purposeSchema,
} from './verification.validator'
import { AppError, ErrorCode } from '@/config/error'
import { db } from '@/db'
import { accountLocks, emailVerificationCodes, users } from '@/db/schema'
import {
  VERIFICATION_CODE_COOLDOWN_TIME,
  VERIFICATION_CODE_EXPIRATION_TIME,
  VERIFICATION_CODE_LENGTH,
  VERIFICATION_CODE_MAX_ATTEMPTS,
  VERIFICATION_CODE_SEND_FREQUENCY_LIMIT,
} from '@/modules/auth/auth.constant'
import { sendVerificationCodeEmail } from '@/services/email.service'
import { generateVerificationCode } from '@/utils/auth'
import { logger } from '@/utils/logger'
import dayjs from 'dayjs'
import { and, desc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm'

/**
 * 发送验证码
 *
 * @param email 邮箱地址
 * @param purpose 用途
 */
export async function sendVerificationCode(
  email: string,
  purpose: z.infer<typeof purposeSchema>,
) {
  // 检查邮箱是否已被注册
  if (purpose === 'register') await isEmailRegistered(email)

  // 检查验证码发送频率
  const existingCode = await db.query.emailVerificationCodes.findFirst({
    where: and(
      eq(emailVerificationCodes.email, email),
      eq(emailVerificationCodes.purpose, purpose),
      eq(emailVerificationCodes.isUsed, false),
    ),
    orderBy: [desc(emailVerificationCodes.createdAt)],
  })
  if (existingCode) {
    const elapsedMs = dayjs().diff(existingCode.createdAt)
    if (elapsedMs < VERIFICATION_CODE_SEND_FREQUENCY_LIMIT) {
      // 计算剩余等待时间（秒）
      const remainingSeconds = Math.ceil(
        (VERIFICATION_CODE_SEND_FREQUENCY_LIMIT - elapsedMs) / 1000,
      )
      throw new AppError(
        `验证码发送过于频繁，请${remainingSeconds}秒后再试`,
        ErrorCode.RATE_LIMIT_EXCEEDED,
        429,
      )
    }
  }

  // 将该邮箱该用途的所有未使用验证码标记为已使用（解决安全漏洞）
  await db
    .update(emailVerificationCodes)
    .set({ isUsed: true })
    .where(
      and(
        eq(emailVerificationCodes.email, email),
        eq(emailVerificationCodes.purpose, purpose),
        eq(emailVerificationCodes.isUsed, false),
      ),
    )

  // 生成数字验证码
  const code = generateVerificationCode(VERIFICATION_CODE_LENGTH)
  const expiresAt = dayjs().add(VERIFICATION_CODE_EXPIRATION_TIME).toDate()
  await db.insert(emailVerificationCodes).values({
    email,
    code,
    purpose,
    expiresAt,
  })

  try {
    // 发送验证码邮件
    await sendVerificationCodeEmail(email, code, purpose)
  } catch (error) {
    logger.error({ err: error }, '发送验证码失败')
  }

  return code
}

/**
 * 验证验证码
 *
 * @param email 邮箱地址
 * @param code 验证码
 * @param purpose 用途
 */
export async function verifyCode(
  email: string,
  code: string,
  purpose: z.infer<typeof purposeSchema>,
) {
  // 确定对应的 lockType，如果 purpose 不应触发锁定，则 lockTypeForVerification 为 null
  const lockTypeForVerification = mapPurposeToLockType(purpose)

  // 根据 email 查询用户 ID
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true },
  })

  // 如果用户不存在且非注册场景，抛出错误
  if (!user && purpose !== 'register') {
    // 防用户枚举，即使找不到用户也抛出相同错误
    throw new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400)
  }

  // 检查账户是否锁定 (仅当用户存在且 lockType 有效时)
  if (user && lockTypeForVerification) {
    const lockRecord = await db.query.accountLocks.findFirst({
      where: and(
        eq(accountLocks.userId, user.id),
        eq(accountLocks.lockType, lockTypeForVerification),
        gt(accountLocks.lockedUntil, new Date()),
      ),
      columns: { lockedUntil: true },
    })
    if (lockRecord?.lockedUntil) {
      const remainingLockMinutes = Math.ceil(
        dayjs(lockRecord.lockedUntil).diff(dayjs()) / (60 * 1000),
      )
      throw new AppError(
        `尝试次数过多，请等待${remainingLockMinutes}分钟后重试`,
        ErrorCode.TOO_MANY_ATTEMPTS,
        429,
      )
    }
  }

  // 查询匹配的验证码
  const verificationCode = await db.query.emailVerificationCodes.findFirst({
    where: and(
      eq(emailVerificationCodes.email, email),
      eq(emailVerificationCodes.purpose, purpose),
      eq(emailVerificationCodes.code, code),
      eq(emailVerificationCodes.isUsed, false),
      gt(emailVerificationCodes.expiresAt, new Date()),
    ),
    orderBy: [desc(emailVerificationCodes.createdAt)],
    columns: { id: true },
  })

  // 处理验证码错误
  if (!verificationCode) {
    // 增加失败次数 (仅当用户存在且 lockType 有效时)
    if (user && lockTypeForVerification) {
      const updatedLockRecords = await db
        .insert(accountLocks)
        .values({
          userId: user.id,
          lockType: lockTypeForVerification,
          failedAttempts: 1,
          lockedUntil: null,
        })
        .onConflictDoUpdate({
          target: [accountLocks.userId, accountLocks.lockType],
          set: { failedAttempts: sql`${accountLocks.failedAttempts} + 1` },
          where: or(
            isNull(accountLocks.lockedUntil),
            lt(accountLocks.lockedUntil, new Date()),
          ),
        })
        .returning({ failedAttempts: accountLocks.failedAttempts })

      // 检查是否需要锁定
      if (
        updatedLockRecords.length > 0 &&
        updatedLockRecords[0].failedAttempts >= VERIFICATION_CODE_MAX_ATTEMPTS
      ) {
        const lockedUntil = dayjs()
          .add(VERIFICATION_CODE_COOLDOWN_TIME, 'millisecond')
          .toDate()
        await db
          .update(accountLocks)
          .set({ lockedUntil })
          .where(
            and(
              eq(accountLocks.userId, user.id),
              eq(accountLocks.lockType, lockTypeForVerification),
            ),
          )
        const cooldownMinutes = VERIFICATION_CODE_COOLDOWN_TIME / (60 * 1000)
        throw new AppError(
          `验证码错误，尝试次数过多，请${cooldownMinutes}分钟后再试`,
          ErrorCode.TOO_MANY_ATTEMPTS,
          429,
        )
      }
    }
    throw new AppError('验证码错误', ErrorCode.INVALID_VERIFICATION_CODE, 400)
  }

  // 验证码正确，标记为已使用
  await db
    .update(emailVerificationCodes)
    .set({ isUsed: true })
    .where(eq(emailVerificationCodes.id, verificationCode.id))

  // 重置锁定状态 (仅当用户存在且 lockType 有效时)
  if (user && lockTypeForVerification) {
    await db
      .update(accountLocks)
      .set({ failedAttempts: 0, lockedUntil: null })
      .where(
        and(
          eq(accountLocks.userId, user.id),
          eq(accountLocks.lockType, lockTypeForVerification),
          or(
            gt(accountLocks.failedAttempts, 0),
            isNull(accountLocks.lockedUntil),
          ),
        ),
      )
  }
}

/**
 * 检查邮箱是否已被注册
 *
 * @param email 邮箱地址
 */
export async function isEmailRegistered(email: string) {
  const registeredUser = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true },
  })
  if (registeredUser)
    throw new AppError('邮箱已被注册', ErrorCode.EMAIL_TAKEN, 400)
}

/**
 * 辅助函数：将 purpose 映射到 lockType
 */
function mapPurposeToLockType(
  purpose: z.infer<typeof purposeSchema>,
): z.infer<typeof accountLockTypeEnumSchema> | null {
  switch (purpose) {
    case 'login':
      return 'emailVerificationLogin'
    case 'resetPassword':
      return 'emailVerificationResetPassword'
    case 'deleteAccount':
      return 'emailVerificationDeleteAccount'
    case 'register':
    default:
      return null
  }
}
