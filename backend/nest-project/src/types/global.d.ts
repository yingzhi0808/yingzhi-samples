import type { users } from "@/database/schema";
import type { InferSelectModel } from "drizzle-orm";
import type { Level } from "pino";
import "express-session";

declare global {
	namespace NodeJS {
		interface ProcessEnv {
			NODE_ENV: "development" | "test" | "production";
			PORT: string;
			LOG_LEVEL: Level;
			SESSION_SECRET: string;
			DATABASE_URL: string;
			REDIS_URL: string;
			DATABASE_IDLE_TIMEOUT: string;
			DATABASE_MAX: string;
		}
	}

	namespace Express {
		interface Request {
			id: string;
			user: InferSelectModel<typeof users>;
		}

		interface Locals {
			body: unknown;
		}
	}
}

declare module "express-session" {
	interface SessionData {
		userId: string;
		ipAddress: string;
		userAgent: string;
	}
}
