import type { Provider } from "@nestjs/common";
import { Scope } from "@nestjs/common";
import { INQUIRER } from "@nestjs/core";
import { PinoLogger } from "nestjs-pino";

export const CONTEXT_AWARE_LOGGER_TOKEN = "CONTEXT_AWARE_LOGGER_TOKEN";

export const ContextAwareLoggerProvider: Provider<PinoLogger> = {
	provide: CONTEXT_AWARE_LOGGER_TOKEN,
	scope: Scope.TRANSIENT, // 确保每次注入都运行工厂函数
	inject: [
		PinoLogger, // 注入由 LoggerModule 提供的单例 PinoLogger 实例
		INQUIRER, // NestJS 提供的 INQUIRER token，用于获取宿主类信息
	],
	useFactory: (
		rootLogger: PinoLogger, // 这是全局的、单例的 PinoLogger 实例
		parentClass: object, // 宿主类的构造函数 (Type<any>) 或其他注入上下文
	): PinoLogger => {
		// 创建一个继承自 rootLogger 的新对象。
		// 这个新对象将使用 rootLogger 的底层 pino 实例和配置，
		// 但可以拥有自己的上下文。
		const contextLogger = Object.create(rootLogger) as PinoLogger;

		// setContext 是 PinoLogger 原型上的方法，因此它在 contextLogger 上可用。
		// 在 contextLogger 上调用它会修改 contextLogger 自己的状态（如果 setContext 使用 this）。
		// PinoLogger 的 setContext 方法是 this.context = context，所以这是安全的。
		if (parentClass?.constructor?.name) {
			contextLogger.setContext(parentClass.constructor.name);
		} else {
			// 如果 inquirer 不是一个类或无法获取名称，则设置一个回退上下文。
			// 这确保了 setContext 总被调用，从而在 contextLogger 实例上初始化 this.context。
			contextLogger.setContext("UndeterminedContext");
		}

		// 当调用 contextLogger 的日志方法（如 info, debug 等）时，
		// 由于 this 指向 contextLogger 本身，它们将正确使用在其上设置的上下文。
		return contextLogger;
	},
};
