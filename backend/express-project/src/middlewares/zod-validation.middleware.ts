import { AppError, ErrorCode } from '@/config/error'
import validate from 'express-zod-safe'

// TODO: 优化联合类型的消息提示，如果提供了多个，如何校验？
/**
 * 参数校验中间件
 */
export const zodValidation: typeof validate = (schemas) =>
  validate({
    ...schemas,
    handler: (error) => {
      const zodError = error[0].errors
      const firstError = zodError.flatten()
      const formErrors = firstError.formErrors
      const fieldErrors = Object.values(firstError.fieldErrors).flat()
      const errorMessage = formErrors[0] ?? fieldErrors[0] ?? '参数校验失败'

      throw new AppError(
        errorMessage,
        ErrorCode.VALIDATION_ERROR,
        400,
        zodError.issues,
      )
    },
  })
