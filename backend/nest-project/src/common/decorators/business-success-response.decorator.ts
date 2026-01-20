import type { Type } from "@nestjs/common";
import { applyDecorators } from "@nestjs/common";
import { ApiExtraModels, ApiOkResponse, getSchemaPath } from "@nestjs/swagger";
import { BusinessSuccessResponseDto } from "../dto/business-success-response.dto";

/**
 * 为 Swagger 文档定义业务成功响应的装饰器
 *
 * @param model 响应数据类型
 * @param options 可选配置项
 * @param options.description 描述信息
 * @param options.isArray 是否为数组
 */
export const BusinessSuccessResponse = <Model extends Type>(
	model: Model,
	options?: { description?: string; isArray?: boolean },
) => {
	const dataProperty = options?.isArray
		? { type: "array", items: { $ref: getSchemaPath(model) } }
		: { $ref: getSchemaPath(model) };

	return applyDecorators(
		ApiExtraModels(BusinessSuccessResponseDto, model),
		ApiOkResponse({
			description: options?.description ?? "请求成功",
			schema: {
				allOf: [
					{ $ref: getSchemaPath(BusinessSuccessResponseDto) },
					{
						properties: {
							data: dataProperty,
						},
					},
				],
			},
		}),
	);
};
