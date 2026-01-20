import { Injectable } from "@nestjs/common";
import type { HealthIndicatorResult } from "@nestjs/terminus";
import { HealthIndicatorService } from "@nestjs/terminus";
import { sql } from "drizzle-orm";
import { timeout } from "radashi";
import type { DrizzleProvider } from "./drizzle.provider";

export interface DrizzlePingCheckSettings {
	/**
	 * 检查应花费的时间 (毫秒)
	 */
	timeout?: number;
}

/**
 * DrizzleHealthIndicator 包含与 Drizzle ORM 相关的健康检查指示器
 */
@Injectable()
export class DrizzleHealthIndicator {
	constructor(
		private readonly healthIndicatorService: HealthIndicatorService,
	) {}

	/**
	 * 实际执行数据库 ping 操作
	 * @param drizzleInstance 要检查的 Drizzle 实例
	 * @param timeoutDuration 超时时间 (毫秒)
	 */
	private async pingDb(
		drizzleInstance: DrizzleProvider,
		timeoutDuration: number,
	) {
		const dbQuery = drizzleInstance.execute(sql`SELECT 1`);
		await Promise.race([
			dbQuery,
			timeout(
				timeoutDuration,
				() => new Error(`Database query timed out after ${timeoutDuration}ms`),
			),
		]);
	}

	/**
	 * 检查 Drizzle 客户端是否能在指定时间内响应，并返回健康状态
	 *
	 * @param key 将用于结果对象的键名
	 * @param drizzleInstance 要检查的 Drizzle 实例
	 * @param options ping 操作的选项，主要是超时设置
	 * @returns 健康检查结果
	 */
	async pingCheck(
		key: string,
		drizzleInstance: DrizzleProvider,
		options: DrizzlePingCheckSettings = {},
	): Promise<HealthIndicatorResult> {
		const timeoutDuration = options.timeout ?? 1000;
		const check = this.healthIndicatorService.check(key);

		try {
			await this.pingDb(drizzleInstance, timeoutDuration);
			return check.up();
		} catch (error: unknown) {
			let errorMessage = "Drizzle database ping failed";
			if (error instanceof Error) {
				errorMessage = error.message;
			}
			return check.down(errorMessage);
		}
	}
}
