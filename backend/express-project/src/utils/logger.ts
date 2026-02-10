import pino from 'pino'

import { loggerConfig } from '@/config/logger'

/**
 * 日志实例
 */
export const logger = pino(loggerConfig)
