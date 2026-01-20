import process from "node:process";
import { registerAs } from "@nestjs/config";
import { RedisStore } from "connect-redis";
import type { SessionOptions } from "express-session";
import { createClient } from "redis";
import {
	SESSION_EXPIRATION_TIME,
	SESSION_ID_COOKIE_NAME,
} from "../common/constants/auth.constant";

export const SESSION_CONFIG = Symbol("SessionConfig");

const client = createClient({ url: process.env.REDIS_URL });
client.connect();

const redisStore = new RedisStore({
	client,
	prefix: "session:",
});

export default registerAs<SessionOptions>(SESSION_CONFIG, () => ({
	name: SESSION_ID_COOKIE_NAME,
	secret: process.env.SESSION_SECRET,
	rolling: true,
	saveUninitialized: false,
	resave: false,
	cookie: {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: SESSION_EXPIRATION_TIME,
	},
	store: redisStore,
}));
