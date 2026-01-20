/**
 * 系统错误码枚举
 * 错误码规则：4 位数字，从 1000 开始
 */
export enum ErrorCode {
	// ----- 通用错误 (1000-1099) -----

	/** 请求参数错误 */
	VALIDATION_ERROR = 1000,
	/** 未认证 */
	UNAUTHORIZED,
	/** 验证码错误 */
	INVALID_VERIFICATION_CODE,
	/** 请求频率过快 */
	RATE_LIMIT_EXCEEDED,
	/** 服务器错误 */
	SERVER_ERROR,
	/** 用户不存在 */
	USER_NOT_FOUND,
	/** 邮箱已被注册 */
	EMAIL_TAKEN,
	/** 尝试次数过多 */
	TOO_MANY_ATTEMPTS,
	/** 邮箱或密码错误 */
	INVALID_CREDENTIALS,
	/** 账户已锁定 */
	ACCOUNT_LOCKED,
}
