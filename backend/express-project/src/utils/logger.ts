import { loggerConfig } from '@/config/logger'
import pino from 'pino'

/**
 * 日志实例
 */
export const logger = pino(loggerConfig)
