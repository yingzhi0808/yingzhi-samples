import { createSelectSchema } from "drizzle-zod";
import { createZodDto } from "nestjs-zod";
import { users } from "@/database/schema";

export class UserVo extends createZodDto(
	createSelectSchema(users, {
		id: (schema) => schema.describe("用户ID"),
		email: (schema) => schema.describe("邮箱"),
		username: (schema) => schema.describe("用户名"),
		avatar: (schema) => schema.describe("头像"),
	}).pick({ id: true, email: true, username: true, avatar: true }),
) {}
