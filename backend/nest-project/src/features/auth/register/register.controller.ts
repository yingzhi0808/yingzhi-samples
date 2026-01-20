import { Body, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "@/common/decorators/public.decorator";
import { UserVo } from "../../../common/vo/user.vo";
import { RegisterDto } from "./dto/register.dto";
import { RegisterService } from "./register.service";

@Public()
@ApiTags("注册")
@Controller("register")
export class RegisterController {
	constructor(private readonly registerService: RegisterService) {}

	/** 注册 */
	@Post()
	async register(@Body() registerDto: RegisterDto): Promise<UserVo> {
		return this.registerService.register(registerDto);
	}
}
