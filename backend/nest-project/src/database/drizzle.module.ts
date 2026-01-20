import process from "node:process";
import type { OnApplicationShutdown } from "@nestjs/common";
import { Global, Inject, Module } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { InjectLogger } from "@/common/decorators/inject-logger.decorator";
import type { DrizzleProvider } from "./drizzle.provider";
import { DRIZZLE_PROVIDER, drizzleProvider } from "./drizzle.provider";

@Global()
@Module({
	providers: [drizzleProvider],
	exports: [drizzleProvider],
})
export class DrizzleModule implements OnApplicationShutdown {
	constructor(
		@Inject(DRIZZLE_PROVIDER)
		private readonly db: DrizzleProvider,
		@InjectLogger()
		private readonly logger: PinoLogger,
	) {}

	async onApplicationShutdown() {
		this.logger.info("[SHUTDOWN] 正在关闭数据库连接...");
		try {
			await this.db.$client.end();
			this.logger.info("[SHUTDOWN] 数据库连接关闭成功");
		} catch (error) {
			this.logger.error("[SHUTDOWN] 关闭数据库连接时发生错误:", error);
		}
		this.logger.info("[SHUTDOWN] 正在退出进程 (code: 0)...");
		process.exit(0);
	}
}
