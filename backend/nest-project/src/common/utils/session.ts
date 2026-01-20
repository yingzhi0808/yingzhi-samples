import { promisify } from "node:util";
import type { Request, Response } from "express";
import { SESSION_ID_COOKIE_NAME } from "@/common/constants/auth.constant";

/**
 * Promise 化 session.regenerate
 *
 * @param session Express session 对象
 */
export const regenerateSession = async (session: Request["session"]) => {
	const regenerate = session.regenerate.bind(session);
	return promisify(regenerate)();
};

/**
 * Promise 化 session.save
 *
 * @param session Express session 对象
 */
export const saveSession = async (session: Request["session"]) => {
	const save = session.save.bind(session);
	return promisify(save)();
};

/**
 * Promise 化 session.destroy，销毁 session 并清除 cookie
 *
 * @param req Express request 对象
 * @param res Express response 对象
 */
export const destroySession = async (req: Request, res: Response) => {
	const destroy = req.session.destroy.bind(req.session);
	await promisify(destroy)();
	res.clearCookie(SESSION_ID_COOKIE_NAME);
};
