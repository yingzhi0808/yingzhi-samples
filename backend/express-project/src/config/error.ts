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

/**
 * 应用程序统一错误类
 * 用于在服务层抛出带有错误码和HTTP状态码的错误
 */

export class AppError extends Error {
  /**
   * 创建应用程序错误
   *
   * @param message 错误消息
   * @param code 错误码枚举值
   * @param status HTTP状态码
   * @param cause 错误原因
   */
  constructor(
    message: string,
    public code: ErrorCode,
    public status = 200,
    public override cause?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}
