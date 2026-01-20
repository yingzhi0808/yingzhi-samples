import { ApiProperty } from "@nestjs/swagger";
import { ErrorCode } from "../constants/error.constant";

export class BusinessErrorResponseDto {
	@ApiProperty({
		enum: ErrorCode,
		description: "业务错误码",
		required: true,
		enumName: "ErrorCode",
		"x-enumNames": [
			"VALIDATION_ERROR",
			"UNAUTHORIZED",
			"INVALID_VERIFICATION_CODE",
			"RATE_LIMIT_EXCEEDED",
			"SERVER_ERROR",
			"USER_NOT_FOUND",
			"EMAIL_TAKEN",
			"TOO_MANY_ATTEMPTS",
			"INVALID_CREDENTIALS",
			"ACCOUNT_LOCKED",
		],
	})
	code!: ErrorCode;

	@ApiProperty({
		type: String,
		description: "错误描述信息",
		required: true,
	})
	message!: string;
}
