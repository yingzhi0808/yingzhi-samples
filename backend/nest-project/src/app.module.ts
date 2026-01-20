import type { OnApplicationShutdown } from "@nestjs/common";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import {
	APP_FILTER,
	APP_GUARD,
	APP_INTERCEPTOR,
	APP_PIPE,
	HttpAdapterHost,
} from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { LoggerErrorInterceptor, LoggerModule, PinoLogger } from "nestjs-pino";
import { ZodSerializerInterceptor } from "nestjs-zod";
import { InjectLogger } from "./common/decorators/inject-logger.decorator";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter";
import { AuthGuard } from "./common/guards/auth.guard";
import { ResponseTransformInterceptor } from "./common/interceptors/response-transform.interceptor";
import { ZodValidationPipe } from "./common/pipes/zod-validation.pipe";
import databaseConfig from "./config/database.config";
import loggerConfig from "./config/logger.config";
import serverConfig from "./config/server.config";
import sessionConfig from "./config/session.config";
import { DrizzleModule } from "./database/drizzle.module";
import { AuthModule } from "./features/auth/auth.module";
import { HealthModule } from "./features/health/health.module";
import { ProfileModule } from "./features/profile/profile.module";
import { VerificationModule } from "./features/verification/verification.module";
import { ContextLoggerModule } from "./logger/context-logger.module";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			load: [databaseConfig, loggerConfig, serverConfig, sessionConfig],
		}),
		LoggerModule.forRootAsync(loggerConfig.asProvider()),
		ContextLoggerModule,
		DrizzleModule,
		AuthModule,
		ProfileModule,
		VerificationModule,
		HealthModule,
	],
	providers: [
		{ provide: APP_GUARD, useClass: AuthGuard },
		{ provide: APP_PIPE, useClass: ZodValidationPipe },
		{ provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
		{ provide: APP_INTERCEPTOR, useClass: ResponseTransformInterceptor },
		{ provide: APP_INTERCEPTOR, useClass: LoggerErrorInterceptor },
		{ provide: APP_FILTER, useClass: GlobalExceptionFilter },
	],
})
export class AppModule implements OnApplicationShutdown {
	constructor(
		@InjectLogger()
		private readonly logger: PinoLogger,
		private readonly adapterHost: HttpAdapterHost<ExpressAdapter>,
	) {}

	async onApplicationShutdown(signal?: string) {
		if (signal != null) {
			this.logger.info(`[SHUTDOWN] 接收到 ${signal} 信号，开始关闭应用...`);
		} else {
			this.logger.info("[SHUTDOWN] 开始关闭应用...");
		}

		const httpServer = this.adapterHost.httpAdapter.getHttpServer();
		httpServer.closeIdleConnections();
	}
}
