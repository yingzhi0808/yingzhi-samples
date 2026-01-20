import process from "node:process";
import { BadRequestException } from "@nestjs/common";
import { createZodValidationPipe } from "nestjs-zod";
import type { ZodError } from "zod";
import { ErrorCode } from "@/common/constants/error.constant";

// TODO: 优化联合类型的消息提示，如果提供了多个，如何校验？

/**
 * Zod 校验管道 (ZodValidationPipe)
 *
 * 这是一个基于 `nestjs-zod` 库创建的自定义校验管道，
 * 它使用 Zod schema 来验证进入请求的数据 (通常是请求体、查询参数或路径参数)。
 * 当 Zod 校验失败时，它会构造一个 `BadRequestException`。
 */
export const ZodValidationPipe = createZodValidationPipe({
	createValidationException: (error: ZodError) => {
		const flattenedError = error.flatten();
		const formErrors = flattenedError.formErrors;
		const fieldErrors = Object.values(flattenedError.fieldErrors).flat();
		const errorMessage = formErrors[0] ?? fieldErrors[0] ?? "参数校验失败";

		return new BadRequestException({
			code: ErrorCode.VALIDATION_ERROR,
			message: errorMessage,
			error: process.env.NODE_ENV !== "production" ? error.issues : undefined,
		});
	},
});
