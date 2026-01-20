import { timestamp } from "drizzle-orm/pg-core";
import { AccountLockType, VerificationPurpose } from "./enums";

export const timestamps = {
	updatedAt: timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
	createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
};
/**
 * 辅助函数：将 purpose 映射到 lockType
 *
 * @param purpose 验证码用途
 */

export function mapPurposeToLockType(purpose: VerificationPurpose) {
	switch (purpose) {
		case VerificationPurpose.LOGIN:
			return AccountLockType.EMAIL_VERIFICATION_LOGIN;
		case VerificationPurpose.RESET_PASSWORD:
			return AccountLockType.EMAIL_VERIFICATION_RESET_PASSWORD;
		case VerificationPurpose.DELETE_ACCOUNT:
			return AccountLockType.EMAIL_VERIFICATION_DELETE_ACCOUNT;
		case VerificationPurpose.REGISTER:
			return null;
	}
}
