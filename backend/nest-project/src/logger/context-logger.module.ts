import { Global, Module } from "@nestjs/common";
import { ContextAwareLoggerProvider } from "./context-logger.provider";

@Global()
@Module({
	providers: [ContextAwareLoggerProvider],
	exports: [ContextAwareLoggerProvider],
})
export class ContextLoggerModule {}
