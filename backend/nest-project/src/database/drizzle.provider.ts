import { ConfigService } from "@nestjs/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { DatabaseConfig } from "@/config/database.config";
import { DATABASE_CONFIG } from "@/config/database.config";
import * as schema from "./schema";

export const DRIZZLE_PROVIDER = Symbol("DrizzleProvider");

/**
 * Drizzle ORM 的 NestJS 自定义提供者 (Custom Provider)，
 * 此对象定义了如何创建和提供 Drizzle ORM 实例 (`db`) 给应用程序。
 */
export const drizzleProvider = {
	provide: DRIZZLE_PROVIDER,
	inject: [ConfigService],
	useFactory: (configService: ConfigService) => {
		const databaseConfig =
			configService.getOrThrow<DatabaseConfig>(DATABASE_CONFIG);
		const { url, ...options } = databaseConfig;
		const client = postgres(url, options);
		const db = drizzle(client, { schema, casing: "snake_case" });

		return db;
	},
};

export type DrizzleProvider = ReturnType<typeof drizzleProvider.useFactory>;
