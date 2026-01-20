import { Module } from "@nestjs/common";
import { VerificationModule } from "@/features/verification/verification.module";
import { LoginController } from "./login.controller";
import { LoginService } from "./login.service";

@Module({
	imports: [VerificationModule],
	controllers: [LoginController],
	providers: [LoginService],
})
export class LoginModule {}
