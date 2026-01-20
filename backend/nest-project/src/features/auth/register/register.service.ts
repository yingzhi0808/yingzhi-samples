import { Inject, Injectable } from "@nestjs/common";
import { hashPassword } from "@/common/utils/auth";
import type { DrizzleProvider } from "@/database/drizzle.provider";
import { DRIZZLE_PROVIDER } from "@/database/drizzle.provider";
import { VerificationPurpose } from "@/database/enums";
import { users } from "@/database/schema";
import { VerificationService } from "@/features/verification/verification.service";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class RegisterService {
	constructor(
		@Inject(DRIZZLE_PROVIDER)
		private readonly db: DrizzleProvider,
		private readonly verificationService: VerificationService,
	) {}

	/**
	 * 用户注册，验证验证码并完成注册
	 */
	async register(registerDto: RegisterDto) {
		const { email, password, code } = registerDto;

		// 验证验证码
		await this.verificationService.verifyCode(
			email,
			code,
			VerificationPurpose.REGISTER,
		);

		// 生成密码哈希
		const passwordHash = await hashPassword(password);

		// 生成随机用户名
		const baseUsername = email.split("@")[0];
		const randomSuffix =
			Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
		const username = `${baseUsername}_${randomSuffix}`;

		// 创建新用户
		const [newUser] = await this.db
			.insert(users)
			.values({
				email,
				username,
				passwordHash,
			})
			.returning({
				id: users.id,
				username: users.username,
				email: users.email,
				avatar: users.avatar,
			});

		return newUser;
	}
}
