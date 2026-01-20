import { Controller, Get, Inject } from "@nestjs/common";
import {
	DiskHealthIndicator,
	HealthCheck,
	HealthCheckService,
	HttpHealthIndicator,
	MemoryHealthIndicator,
} from "@nestjs/terminus";
import { Public } from "@/common/decorators/public.decorator";
import { DrizzleHealthIndicator } from "@/database/drizzle.health";
import type { DrizzleProvider } from "@/database/drizzle.provider";
import { DRIZZLE_PROVIDER } from "@/database/drizzle.provider";

@Controller("health")
export class HealthController {
	constructor(
		private readonly health: HealthCheckService,
		private readonly drizzleIndicator: DrizzleHealthIndicator,
		private readonly http: HttpHealthIndicator,
		private readonly disk: DiskHealthIndicator,
		private readonly memory: MemoryHealthIndicator,
		@Inject(DRIZZLE_PROVIDER) private readonly drizzleInstance: DrizzleProvider,
	) {}

	@Get()
	@Public()
	@HealthCheck()
	async check() {
		return this.health.check([
			async () =>
				this.drizzleIndicator.pingCheck("database", this.drizzleInstance, {
					timeout: 100,
				}),
			async () => this.http.pingCheck("nestjs-docs", "https://docs.nestjs.com"),
			async () =>
				this.http.responseCheck(
					"my-external-service",
					"https://my-external-service.com",
					(res) => res.status === 204,
				),
			async () =>
				this.disk.checkStorage("storage", { path: "/", thresholdPercent: 0.8 }),
			async () => this.memory.checkHeap("memory_heap", 1 * 1024 * 1024 * 1024),
			async () => this.memory.checkRSS("memory_rss", 1 * 1024 * 1024 * 1024),
		]);
	}
}
