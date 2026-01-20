/** 验证码用途 */
export enum VerificationPurpose {
	/** 注册 */
	REGISTER = "register",
	/** 登录 */
	LOGIN = "login",
	/** 重置密码 */
	RESET_PASSWORD = "resetPassword",
	/** 删除账户 */
	DELETE_ACCOUNT = "deleteAccount",
}

/** 账户锁定类型 */
export enum AccountLockType {
	/** 密码登录 */
	PASSWORD_LOGIN = "passwordLogin",
	/** 邮件验证码登录 */
	EMAIL_VERIFICATION_LOGIN = "emailVerificationLogin",
	/** 邮件验证码重置密码 */
	EMAIL_VERIFICATION_RESET_PASSWORD = "emailVerificationResetPassword",
	/** 邮件验证码删除账户 */
	EMAIL_VERIFICATION_DELETE_ACCOUNT = "emailVerificationDeleteAccount",
}
