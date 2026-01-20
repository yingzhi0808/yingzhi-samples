import process from "node:process";
import { defineConfig } from "drizzle-kit";

process.loadEnvFile("./.env.development");

export default defineConfig({
	out: "./src/database/migrations",
	schema: "./src/database/schema.ts",
	dialect: "postgresql",
	dbCredentials: {
		url: process.env.DATABASE_URL,
	},
	casing: "snake_case",
});
