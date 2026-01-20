import process from "node:process";
import { registerAs } from "@nestjs/config";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";
import type { Request, Response } from "express";
import type { Params } from "nestjs-pino";
import { multistream } from "pino";
import type { StdSerializedResults } from "pino-http";

dayjs.extend(utc);
dayjs.extend(timezone);

export const LOGGER_CONFIG = Symbol("LoggerConfig");

export type LoggerConfig = Params;

export default registerAs<LoggerConfig>(LOGGER_CONFIG, () => ({
	pinoHttp: [
		{
			level: process.env.LOG_LEVEL,
			quietReqLogger: true,
			formatters: { level: (label) => ({ level: label }) },
			serializers: {
				req: (req: StdSerializedResults["req"]) => {
					const raw = req.raw as Request;
					return { ...req, body: raw.body as unknown };
				},
				res: (res: StdSerializedResults["res"]) => {
					const locals = (res.raw as Response).locals;
					return { ...res, body: locals.body };
				},
			},
			customSuccessMessage: (req, res) =>
				`${req.method} ${req.url} ${res.statusCode}`,
			customErrorMessage: (req, res) =>
				`${req.method} ${req.url} ${res.statusCode}`,
			genReqId: (req) =>
				(req as Request).headers["x-request-id"] ?? crypto.randomUUID(),
			customProps: (req) => ({ userId: (req as Request).session?.userId }),
			...(process.env.NODE_ENV === "production"
				? {}
				: { transport: { target: "pino-pretty" } }),
		},
		multistream(
			[
				{ level: "debug", stream: process.stdout },
				{ level: "error", stream: process.stderr },
			],
			{ dedupe: true },
		),
	],
}));
