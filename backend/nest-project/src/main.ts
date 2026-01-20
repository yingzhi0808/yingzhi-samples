import { ShutdownSignal, VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import type { SessionOptions } from "express-session";
import session from "express-session";
import { Logger } from "nestjs-pino";
import { patchNestJsSwagger } from "nestjs-zod";
import { AppModule } from "./app.module";
import { BusinessSuccessResponseDto } from "./common/dto/business-success-response.dto";
import { transformSuccessResponses } from "./common/utils/swagger-transformer";
import type { ServerConfig } from "./config/server.config";
import { SERVER_CONFIG } from "./config/server.config";
import { SESSION_CONFIG } from "./config/session.config";

// import metadata from './metadata'

patchNestJsSwagger();

// https://github.com/nestjs/nest/issues/14432
// https://stackoverflow.com/questions/690415/in-what-order-should-i-send-signals-to-gracefully-shutdown-processes
// https://dev.to/yusadolat/nodejs-graceful-shutdown-a-beginners-guide-40b6
// process.on('SIGTERM', () => {})

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		bufferLogs: true,
	});

	app.enable("trust proxy");
	app.disable("x-powered-by");

	app.enableShutdownHooks([ShutdownSignal.SIGTERM]);
	app.setGlobalPrefix("api");
	app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
	const logger = app.get(Logger);
	app.useLogger(logger);

	app.use(cookieParser());

	const configService = app.get(ConfigService);
	const sessionConfig =
		configService.getOrThrow<SessionOptions>(SESSION_CONFIG);
	app.use(session(sessionConfig));

	const swaggerConfig = new DocumentBuilder().addBearerAuth().build();
	// await SwaggerModule.loadPluginMetadata(metadata)
	let document = SwaggerModule.createDocument(app, swaggerConfig, {
		operationIdFactory: (_: string, methodKey: string) => methodKey,
		extraModels: [BusinessSuccessResponseDto],
	});
	document = transformSuccessResponses(document);
	SwaggerModule.setup("swagger", app, document, {
		swaggerOptions: { persistAuthorization: true },
	});

	const serverConfig = configService.getOrThrow<ServerConfig>(SERVER_CONFIG);
	await app.listen(serverConfig.port);
	logger.log(`Application is running on: ${await app.getUrl()}`);
}

bootstrap();
