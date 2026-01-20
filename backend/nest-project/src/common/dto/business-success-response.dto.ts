import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export class BusinessSuccessResponseDto extends createZodDto(
	z.object({
		code: z.number().describe("业务状态码，0 表示成功"),
		message: z.string().describe("成功描述信息"),
		data: z.unknown().describe("实际的业务数据"),
	}),
) {}
