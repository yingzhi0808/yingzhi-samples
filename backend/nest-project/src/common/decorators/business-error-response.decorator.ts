import type { HttpStatus } from "@nestjs/common";
import { applyDecorators } from "@nestjs/common";
import { ApiExtraModels, ApiResponse, getSchemaPath } from "@nestjs/swagger";
import type { ErrorCode } from "@/common/constants/error.constant";
import { BusinessErrorResponseDto } from "@/common/dto/business-error-response.dto";

/**
 * 为 Swagger 文档定义业务错误响应的装饰器
 *
 * @param httpStatus 此错误对应的 HTTP 状态码
 * @param code 业务错误码 (来自 ErrorCode 枚举)
 * @param description 在 Swagger UI 中对此特定错误响应的描述文本
 */
export const BusinessErrorResponse = (
	httpStatus: HttpStatus,
	code: ErrorCode,
	description: string,
) =>
	applyDecorators(
		ApiExtraModels(BusinessErrorResponseDto),
		ApiResponse({
			status: httpStatus,
			description,
			schema: {
				allOf: [
					{ $ref: getSchemaPath(BusinessErrorResponseDto) },
					{
						properties: {
							code: { type: "number", example: code },
						},
					},
				],
			},
		}),
	);
