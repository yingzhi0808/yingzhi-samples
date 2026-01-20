import process from "node:process";
import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import { Catch, HttpException, HttpStatus } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import type { Response } from "express";
import { PinoLogger } from "nestjs-pino";
import { ErrorCode } from "@/common/constants/error.constant";

/**
 * 全局异常过滤器 (GlobalExceptionFilter)
 *
 * 此过滤器旨在捕获应用程序中所有未被处理的异常，
 * 它能够区分处理 NestJS 内置的 `HttpException` 和其他未知类型的错误。
 *
 * - 对于 `HttpException`，它会直接将异常的响应内容和状态码返回给客户端。
 * - 对于其他所有未预料到的错误 (通常是服务器内部错误)，它会：
 *   1. 使用 PinoLogger 记录详细的错误信息，包括错误堆栈和请求 ID，便于追踪和调试。
 *   2. 向客户端返回一个标准的 500 内部服务器错误响应，其中包含统一的错误码和提示信息。
 *   3. 在非生产环境下，错误响应中会包含原始错误堆栈信息，以方便开发调试。
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
	constructor(
		private readonly httpAdapterHost: HttpAdapterHost,
		private readonly logger: PinoLogger,
	) {}

	catch(exception: unknown, host: ArgumentsHost) {
		const { httpAdapter } = this.httpAdapterHost;

		const ctx = host.switchToHttp();
		const response = ctx.getResponse<Response>();

		if (exception instanceof HttpException) {
			httpAdapter.reply(
				response,
				exception.getResponse(),
				exception.getStatus(),
			);
		} else {
			this.logger.error({ err: exception }, "未处理的服务器错误");

			httpAdapter.reply(
				response,
				{
					code: ErrorCode.SERVER_ERROR,
					message: "服务器错误，请稍后再试",
					error:
						process.env.NODE_ENV !== "production"
							? exception instanceof Error
								? exception.stack
								: exception
							: undefined,
				},
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}
}
