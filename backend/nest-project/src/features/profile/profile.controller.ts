import { Controller, Get, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { pick } from "radashi";
import { UserVo } from "@/common/vo/user.vo";

@ApiTags("用户信息")
@ApiBearerAuth()
@Controller("profile")
export class ProfileController {
	/** 获取当前用户信息 */
	@Get("get-current-user")
	async getCurrentUser(@Req() req: Request): Promise<UserVo> {
		const user = req.user;
		return pick(user, ["id", "username", "email", "avatar"]);
	}
}
