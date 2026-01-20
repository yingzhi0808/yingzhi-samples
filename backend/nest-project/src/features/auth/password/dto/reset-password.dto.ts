import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import {
	codeSchema,
	emailSchema,
	passwordSchema,
} from "@/features/auth/register/dto/register.dto";

export const resetPasswordSchema = z.object({
	email: emailSchema,
	code: codeSchema,
	newPassword: passwordSchema,
});

export class ResetPasswordDto extends createZodDto(resetPasswordSchema) {}
