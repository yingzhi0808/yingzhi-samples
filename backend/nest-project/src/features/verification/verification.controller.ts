import { Body, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "@/common/decorators/public.decorator";
import { SendCodeDto } from "./dto/send-code.dto";
import { VerificationService } from "./verification.service";

@Public()
@ApiTags("验证码")
@Controller("verification")
export class VerificationController {
	constructor(private readonly verificationService: VerificationService) {}

	/** 发送验证码 */
	@Post("send-code")
	async sendCode(@Body() sendCodeDto: SendCodeDto): Promise<void> {
		await this.verificationService.sendCode(sendCodeDto);
	}
}
