import type { LoggerOptions } from 'pino'
import process from 'node:process'
import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone.js'
import utc from 'dayjs/plugin/utc.js'

dayjs.extend(utc)
dayjs.extend(timezone)

/**
 * 基础日志配置
 */
const baseLoggerConfig: LoggerOptions = {
  level: process.env.LOG_LEVEL,
  formatters: {
    level: (label) => ({ level: label }),
  },
}

/**
 * 开发环境日志配置
 */
const developmentLoggerConfig: LoggerOptions = {
  ...baseLoggerConfig,
  transport: {
    target: 'pino-pretty',
  },
}

/**
 * 生产环境日志配置
 */
const productionLoggerConfig: LoggerOptions = {
  ...baseLoggerConfig,
}

export const loggerConfig =
  process.env.NODE_ENV === 'production'
    ? productionLoggerConfig
    : developmentLoggerConfig
