import type {
	CallHandler,
	ExecutionContext,
	NestInterceptor,
} from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import type { Response } from "express";
import {
	isArray,
	isBoolean,
	isDate,
	isNullish,
	isNumber,
	isPlainObject,
	isString,
} from "radashi";
import { map } from "rxjs/operators";

/**
 * 响应转换拦截器 (ResponseTransformInterceptor)
 *
 * 此拦截器用于统一和标准化应用程序成功响应的格式，它会拦截控制器处理函数返回的数据，
 * 如果返回的数据是可被序列化的，则将其包装在一个包含 `code`、`message` 和 `data` 字段的标准结构中。
 * 如果返回的数据不是可被序列化的，（例如，文件或流等），则直接返回原始数据，不进行包装。
 */
@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor {
	intercept(context: ExecutionContext, next: CallHandler<unknown>) {
		const ctx = context.switchToHttp();
		const response = ctx.getResponse<Response>();

		return next.handle().pipe(
			map((data) => {
				if (
					isString(data) ||
					isNumber(data) ||
					isBoolean(data) ||
					isPlainObject(data) ||
					isArray(data) ||
					isDate(data) ||
					isNullish(data)
				) {
					const responseBody = {
						code: 0,
						message: "请求成功",
						data: data ?? null,
					};

					// 存储响应体用于后续的日志记录或其他中间件处理
					response.locals.body = responseBody;
					return responseBody;
				}

				return data;
			}),
		);
	}
}
