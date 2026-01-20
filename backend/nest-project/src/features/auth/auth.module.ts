import { Module } from "@nestjs/common";
import { RouterModule } from "@nestjs/core";
import { LoginModule } from "./login/login.module";
import { LogoutModule } from "./logout/logout.module";
import { PasswordModule } from "./password/password.module";
import { RegisterModule } from "./register/register.module";

@Module({
	imports: [
		RegisterModule,
		LoginModule,
		LogoutModule,
		PasswordModule,
		RouterModule.register([
			{
				path: "auth",
				module: RegisterModule,
			},
			{
				path: "auth",
				module: LoginModule,
			},
			{
				path: "auth",
				module: LogoutModule,
			},
			{
				path: "auth",
				module: PasswordModule,
			},
		]),
	],
})
export class AuthModule {}
