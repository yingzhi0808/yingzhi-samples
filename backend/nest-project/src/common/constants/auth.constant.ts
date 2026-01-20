/**
 * 会话ID的Cookie名称
 */
export const SESSION_ID_COOKIE_NAME = "sessionId";

/**
 * 会话过期时间
 */
export const SESSION_EXPIRATION_TIME = 7 * 24 * 60 * 60 * 1000; // 7天

/**
 * 验证码长度
 */
export const VERIFICATION_CODE_LENGTH = 6;

/**
 * 验证码过期时间
 */
export const VERIFICATION_CODE_EXPIRATION_TIME = 15 * 60 * 1000; // 15分钟

/**
 * 验证码发送频率限制
 */
export const VERIFICATION_CODE_SEND_FREQUENCY_LIMIT = 1 * 60 * 1000; // 1分钟

/**
 * 验证码最大尝试次数
 */
export const VERIFICATION_CODE_MAX_ATTEMPTS = 5;

/**
 * 验证码尝试次数达到上限后的冷却时间
 */
export const VERIFICATION_CODE_COOLDOWN_TIME = 30 * 60 * 1000; // 30分钟
