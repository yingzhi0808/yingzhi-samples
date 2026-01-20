import { Module } from "@nestjs/common";
import { VerificationModule } from "@/features/verification/verification.module";
import { PasswordController } from "./password.controller";
import { PasswordService } from "./password.service";

@Module({
	imports: [VerificationModule],
	controllers: [PasswordController],
	providers: [PasswordService],
})
export class PasswordModule {}
