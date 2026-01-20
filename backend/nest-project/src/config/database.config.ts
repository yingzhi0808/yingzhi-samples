import process from "node:process";
import { registerAs } from "@nestjs/config";

export const DATABASE_CONFIG = Symbol("DatabaseConfig");

export interface DatabaseConfig {
	url: string;
	idle_timeout: number;
	max: number;
}

export default registerAs<DatabaseConfig>(DATABASE_CONFIG, () => ({
	url: process.env.DATABASE_URL,
	idle_timeout: Number.parseInt(process.env.DATABASE_IDLE_TIMEOUT ?? "20"),
	max: Number.parseInt(process.env.DATABASE_MAX ?? "20"),
}));
