import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import { DrizzleHealthIndicator } from "@/database/drizzle.health";
import { HealthController } from "./health.controller";

@Module({
	imports: [TerminusModule.forRoot({ logger: false }), HttpModule],
	controllers: [HealthController],
	providers: [DrizzleHealthIndicator],
})
export class HealthModule {}
