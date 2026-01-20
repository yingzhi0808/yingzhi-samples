import process from "node:process";
import { registerAs } from "@nestjs/config";

export const SERVER_CONFIG = Symbol("ServerConfig");

export interface ServerConfig {
	port: number;
}

export default registerAs<ServerConfig>(SERVER_CONFIG, () => ({
	port: Number.parseInt(process.env.PORT ?? "3000"),
}));
