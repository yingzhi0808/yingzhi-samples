import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import {
	codeSchema,
	emailSchema,
} from "@/features/auth/register/dto/register.dto";

export const codeLoginSchema = z.object({
	email: emailSchema,
	code: codeSchema,
});

export class CodeLoginDto extends createZodDto(codeLoginSchema) {}
