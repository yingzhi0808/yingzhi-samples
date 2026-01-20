import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { ErrorCode } from "@/common/constants/error.constant";
import { hashPassword } from "@/common/utils/auth";
import type { DrizzleProvider } from "@/database/drizzle.provider";
import { DRIZZLE_PROVIDER } from "@/database/drizzle.provider";
import { VerificationPurpose } from "@/database/enums";
import { accountLocks, users } from "@/database/schema";
import { VerificationService } from "@/features/verification/verification.service";
import { ResetPasswordDto } from "./dto/reset-password.dto";

@Injectable()
export class PasswordService {
	constructor(
		@Inject(DRIZZLE_PROVIDER)
		private readonly db: DrizzleProvider,
		private readonly verificationService: VerificationService,
	) {}

	/** 重置密码 */
	async resetPassword(resetPasswordDto: ResetPasswordDto) {
		const { email, code, newPassword } = resetPasswordDto;

		// 查找用户
		const user = await this.db.query.users.findFirst({
			where: and(eq(users.email, email), eq(users.isActive, true)),
			columns: { id: true },
		});
		if (!user) {
			throw new NotFoundException({
				code: ErrorCode.USER_NOT_FOUND,
				message: "用户不存在",
			});
		}

		// 验证验证码
		await this.verificationService.verifyCode(
			email,
			code,
			VerificationPurpose.RESET_PASSWORD,
		);

		// 生成新密码哈希
		const passwordHash = await hashPassword(newPassword);

		// 在事务中更新密码并清除所有相关锁定记录
		await this.db.transaction(async (tx) => {
			// 1. 更新用户密码
			await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));

			// 2. 清除该用户的所有账户锁定记录
			await tx.delete(accountLocks).where(eq(accountLocks.userId, user.id));
		});
	}
}
