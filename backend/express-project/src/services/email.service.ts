import type { purposeSchema } from '@/modules/verification/verification.validator'
import type { z } from 'zod'

/**
 * 发送邮件的接口，实际项目中可以集成nodemailer、AWS SES等
 */
export interface EmailOptions {
  to: string
  subject: string
  text?: string
  html?: string
}

/**
 * 发送邮件
 * 注意：这是一个模拟实现，实际项目中应当集成真实的邮件服务
 *
 * @param _options 邮件选项
 * @returns 发送结果
 */
export async function sendEmail(_options: EmailOptions) {
  // TODO: 在生产环境中集成实际的邮件服务
  // 例如使用nodemailer或AWS SES等

  return true
}

/**
 * 发送验证码邮件
 *
 * @param to 收件人邮箱
 * @param code 验证码
 * @param purpose 用途（例如：注册、登录）
 * @returns 发送结果
 */
export async function sendVerificationCodeEmail(
  to: string,
  code: string,
  purpose: z.infer<typeof purposeSchema>,
) {
  const purposeText =
    purpose === 'register' ? '注册' : purpose === 'login' ? '登录' : '密码重置'
  const subject = `您的${purposeText}验证码`

  const text = `
您好！

您的${purposeText}验证码是：${code}

该验证码将在15分钟后失效，请尽快使用。

如果您没有请求此验证码，请忽略此邮件。
`

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #333;">您的${purposeText}验证码</h2>
  <p>您好！</p>
  <p>您的${purposeText}验证码是：</p>
  <div style="text-align: center; margin: 20px 0;">
    <div style="display: inline-block; padding: 10px 20px; background-color: #f5f5f5; border-radius: 4px; font-size: 24px; font-weight: bold; letter-spacing: 2px; color: #333;">
      ${code}
    </div>
  </div>
  <p>该验证码将在<strong>15分钟</strong>后失效，请尽快使用。</p>
  <p>如果您没有请求此验证码，请忽略此邮件。</p>
</div>
`

  return sendEmail({
    to,
    subject,
    text,
    html,
  })
}
