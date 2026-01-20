import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { emailSchema } from "@/features/auth/register/dto/register.dto";

export const passwordLoginSchema = z.object({
	email: emailSchema,
	password: z
		.string({ required_error: "请输入密码" })
		.min(1, { message: "请输入密码" })
		.describe("密码"),
});

export class PasswordLoginDto extends createZodDto(passwordLoginSchema) {}
