import { Body, Controller, Post, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { Public } from "@/common/decorators/public.decorator";
import {
	destroySession,
	regenerateSession,
	saveSession,
} from "@/common/utils/session";
import { UserVo } from "../../../common/vo/user.vo";
import { CodeLoginDto } from "./dto/code-login.dto";
import { PasswordLoginDto } from "./dto/password-login.dto";
import { LoginService } from "./login.service";

@Public()
@ApiTags("登录")
@Controller("login")
export class LoginController {
	constructor(private readonly loginService: LoginService) {}

	/** 邮箱验证码登录 */
	@Post("code")
	async codeLogin(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
		@Body() body: CodeLoginDto,
	): Promise<UserVo> {
		try {
			const user = await this.loginService.codeLogin(body.email, body.code);
			await this.handleLoginSession(req, user.id);
			return user;
		} catch (error) {
			await destroySession(req, res);
			throw error;
		}
	}

	/** 邮箱密码登录 */
	@Post("password")
	async passwordLogin(
		@Req() req: Request,
		@Res({ passthrough: true }) res: Response,
		@Body() body: PasswordLoginDto,
	): Promise<UserVo> {
		try {
			const user = await this.loginService.passwordLogin(
				body.email,
				body.password,
			);
			await this.handleLoginSession(req, user.id);
			return user;
		} catch (error) {
			await destroySession(req, res);
			throw error;
		}
	}

	/** 封装 session 处理逻辑 */
	private async handleLoginSession(req: Request, userId: string) {
		// 重置会话
		await regenerateSession(req.session);

		// 设置会话数据
		req.session.userId = userId;
		req.session.ipAddress = req.ip;
		req.session.userAgent = req.header("User-Agent");

		// 保存会话
		await saveSession(req.session);
	}
}
