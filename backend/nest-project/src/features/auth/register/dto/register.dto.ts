import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { VERIFICATION_CODE_LENGTH } from "@/common/constants/auth.constant";

export const codeSchema = z
	.string({ required_error: "请输入验证码" })
	.length(VERIFICATION_CODE_LENGTH, {
		message: `验证码长度必须为${VERIFICATION_CODE_LENGTH}位`,
	})
	.describe("验证码");

export const emailSchema = z
	.string({ required_error: "请输入邮箱" })
	.email({ message: "请输入有效的邮箱地址" })
	.max(255, { message: "邮箱地址过长" })
	.describe("邮箱");

export const passwordSchema = z
	.string({ required_error: "请输入密码" })
	.min(8, { message: "密码最少8个字符" })
	.max(50, { message: "密码最多50个字符" })
	.regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
		message: "密码必须包含至少一个小写字母、一个大写字母和一个数字",
	})
	.describe("密码");

export const registerSchema = z.object({
	email: emailSchema,
	password: passwordSchema,
	code: codeSchema,
});

export class RegisterDto extends createZodDto(registerSchema) {}
