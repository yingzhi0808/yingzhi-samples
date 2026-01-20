import { Controller, Post, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { Public } from "@/common/decorators/public.decorator";
import { destroySession } from "@/common/utils/session";

@Public()
@ApiTags("退出登录")
@Controller("logout")
export class LogoutController {
	/** 退出登录 */
	@Post()
	async logout(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
	): Promise<void> {
		await destroySession(req, res);
	}
}
