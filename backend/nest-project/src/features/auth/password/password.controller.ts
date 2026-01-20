import { Body, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "@/common/decorators/public.decorator";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { PasswordService } from "./password.service";

@Public()
@ApiTags("重置密码")
@Controller("password")
export class PasswordController {
	constructor(private readonly passwordService: PasswordService) {}

	/** 重置密码 */
	@Post("reset")
	async resetPassword(
		@Body() resetPasswordDto: ResetPasswordDto,
	): Promise<void> {
		await this.passwordService.resetPassword(resetPasswordDto);
	}
}
