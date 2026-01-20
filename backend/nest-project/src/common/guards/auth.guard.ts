import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { and, eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { ErrorCode } from "@/common/constants/error.constant";
import { IS_PUBLIC_KEY } from "@/common/decorators/public.decorator";
import type { DrizzleProvider } from "@/database/drizzle.provider";
import { DRIZZLE_PROVIDER } from "@/database/drizzle.provider";
import { users } from "@/database/schema";
import { destroySession } from "../utils/session";

/**
 * 认证守卫 (AuthGuard)
 * 此守卫用于保护需要用户登录才能访问的路由。
 */
@Injectable()
export class AuthGuard implements CanActivate {
	constructor(
		@Inject(DRIZZLE_PROVIDER)
		private readonly db: DrizzleProvider,
		private readonly reflector: Reflector,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
			context.getHandler(),
			context.getClass(),
		]);

		if (isPublic) return true;

		const request = context.switchToHttp().getRequest<Request>();
		const response = context.switchToHttp().getResponse<Response>();
		const userId = request.session.userId;

		if (userId != null) {
			const user = await this.db.query.users.findFirst({
				where: and(eq(users.id, userId), eq(users.isActive, true)),
			});
			if (user) {
				request.user = user;
				return true;
			}
		}

		await destroySession(request, response);

		throw new UnauthorizedException({
			code: ErrorCode.UNAUTHORIZED,
			message: "未登录或会话已过期",
		});
	}
}
