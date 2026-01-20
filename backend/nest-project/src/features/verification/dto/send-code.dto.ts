import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { VerificationPurpose } from "@/database/enums";
import { emailSchema } from "@/features/auth/register/dto/register.dto";

export const purposeSchema = z
	.nativeEnum(VerificationPurpose, {
		required_error: "请选择验证码用途",
	})
	.describe("验证码用途");

export const sendVerificationCodeSchema = z.object({
	email: emailSchema,
	purpose: purposeSchema,
});

export class SendCodeDto extends createZodDto(sendVerificationCodeSchema) {}
