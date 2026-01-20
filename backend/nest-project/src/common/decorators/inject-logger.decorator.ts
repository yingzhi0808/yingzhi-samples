import { Inject } from "@nestjs/common";
import { CONTEXT_AWARE_LOGGER_TOKEN } from "../../logger/context-logger.provider";

/**
 * 注入一个 PinoLogger 实例，该实例的上下文会自动设置为当前类的名称
 *
 * @example
 * class MyService {
 *   constructor(@InjectLogger() private readonly logger: PinoLogger) {
 *     this.logger.info('Hello from MyService!');
 *   }
 * }
 */
export const InjectLogger = (): ParameterDecorator & PropertyDecorator =>
	Inject(CONTEXT_AWARE_LOGGER_TOKEN);
