import {
	BadRequestException,
	ForbiddenException,
	Inject,
	Injectable,
} from "@nestjs/common";
import dayjs from "dayjs";
import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import {
	VERIFICATION_CODE_COOLDOWN_TIME,
	VERIFICATION_CODE_MAX_ATTEMPTS,
} from "@/common/constants/auth.constant";
import { ErrorCode } from "@/common/constants/error.constant";
import { verifyPassword } from "@/common/utils/auth";
import type { DrizzleProvider } from "@/database/drizzle.provider";
import { DRIZZLE_PROVIDER } from "@/database/drizzle.provider";
import { AccountLockType, VerificationPurpose } from "@/database/enums";
import { accountLocks, users } from "@/database/schema";
import { VerificationService } from "@/features/verification/verification.service";

@Injectable()
export class LoginService {
	constructor(
		@Inject(DRIZZLE_PROVIDER)
		private readonly db: DrizzleProvider,
		private readonly verificationService: VerificationService,
	) {}

	/**
	 * 邮箱验证码登录
	 *
	 * @param email 邮箱地址
	 * @param code 验证码
	 * @param userAgent 用户代理
	 */
	async codeLogin(email: string, code: string, userAgent?: string) {
		// 检查用户是否存在
		const user = await this.db.query.users.findFirst({
			where: and(eq(users.email, email), eq(users.isActive, true)),
			columns: { id: true, email: true, username: true, avatar: true },
		});
		if (!user) {
			// 防用户枚举，即使找不到用户也抛出相同错误
			throw new BadRequestException({
				code: ErrorCode.INVALID_VERIFICATION_CODE,
				message: "验证码错误",
			});
		}

		// 验证验证码
		await this.verificationService.verifyCode(
			email,
			code,
			VerificationPurpose.LOGIN,
		);

		// 更新用户登录信息
		await this.db
			.update(users)
			.set({
				lastLoginAt: new Date(),
				lastLoginUserAgent: userAgent,
			})
			.where(eq(users.id, user.id));

		return user;
	}

	/**
	 * 密码登录
	 *
	 * @param email 邮箱地址
	 * @param password 密码
	 * @param userAgent 用户代理
	 */
	async passwordLogin(email: string, password: string, userAgent?: string) {
		// 检查用户是否存在
		const user = await this.db.query.users.findFirst({
			where: and(eq(users.email, email), eq(users.isActive, true)),
			columns: {
				id: true,
				email: true,
				username: true,
				avatar: true,
				passwordHash: true,
			},
		});
		if (!user) {
			// 防用户枚举，即使找不到用户也抛出相同错误
			throw new BadRequestException({
				code: ErrorCode.INVALID_CREDENTIALS,
				message: "邮箱或密码错误",
			});
		}

		// 检查密码登录是否被锁定
		const lockRecord = await this.db.query.accountLocks.findFirst({
			where: and(
				eq(accountLocks.userId, user.id),
				eq(accountLocks.lockType, AccountLockType.PASSWORD_LOGIN),
				gt(accountLocks.lockedUntil, new Date()),
			),
			columns: { lockedUntil: true },
		});
		if (lockRecord?.lockedUntil) {
			const remainingMinutes = Math.ceil(
				dayjs(lockRecord.lockedUntil).diff(dayjs()) / (60 * 1000),
			);
			throw new ForbiddenException({
				code: ErrorCode.ACCOUNT_LOCKED,
				message: `账户已锁定，请${remainingMinutes}分钟后再试`,
			});
		}

		// 验证密码
		const isPasswordValid = await verifyPassword(user.passwordHash, password);
		if (!isPasswordValid) {
			// 更新锁定记录
			const updatedLockRecords = await this.db
				.insert(accountLocks)
				.values({
					userId: user.id,
					lockType: AccountLockType.PASSWORD_LOGIN,
					failedAttempts: 1,
					lockedUntil: null,
				})
				.onConflictDoUpdate({
					target: [accountLocks.userId, accountLocks.lockType],
					set: {
						failedAttempts: sql`${accountLocks.failedAttempts} + 1`,
						updatedAt: new Date(),
					},
					where: or(
						isNull(accountLocks.lockedUntil),
						lt(accountLocks.lockedUntil, new Date()),
					),
				})
				.returning({ failedAttempts: accountLocks.failedAttempts });

			// 检查是否需要锁定
			let shouldLock = false;
			if (updatedLockRecords.length > 0) {
				if (
					updatedLockRecords[0].failedAttempts >= VERIFICATION_CODE_MAX_ATTEMPTS
				) {
					shouldLock = true;
				}
			}
			if (shouldLock) {
				// 锁定账户
				const lockedUntil = dayjs()
					.add(VERIFICATION_CODE_COOLDOWN_TIME, "millisecond")
					.toDate();
				await this.db
					.update(accountLocks)
					.set({ lockedUntil, updatedAt: new Date() })
					.where(
						and(
							eq(accountLocks.userId, user.id),
							eq(accountLocks.lockType, AccountLockType.PASSWORD_LOGIN),
						),
					);
				const cooldownMinutes = VERIFICATION_CODE_COOLDOWN_TIME / (60 * 1000);
				throw new ForbiddenException({
					code: ErrorCode.ACCOUNT_LOCKED,
					message: `邮箱或密码错误，尝试次数过多，账户已锁定${cooldownMinutes}分钟`,
				});
			} else {
				throw new BadRequestException({
					code: ErrorCode.INVALID_CREDENTIALS,
					message: "邮箱或密码错误",
				});
			}
		}

		// 密码正确：重置锁定状态并更新用户登录信息
		await this.db.transaction(async (tx) => {
			await tx
				.update(accountLocks)
				.set({ failedAttempts: 0, lockedUntil: null, updatedAt: new Date() })
				.where(
					and(
						eq(accountLocks.userId, user.id),
						eq(accountLocks.lockType, AccountLockType.PASSWORD_LOGIN),
						gt(accountLocks.failedAttempts, 0),
					),
				);
			await tx
				.update(users)
				.set({
					lastLoginAt: new Date(),
					lastLoginUserAgent: userAgent,
				})
				.where(eq(users.id, user.id));
		});

		return {
			id: user.id,
			email: user.email,
			username: user.username,
			avatar: user.avatar,
		};
	}
}
