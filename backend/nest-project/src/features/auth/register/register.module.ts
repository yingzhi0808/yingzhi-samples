import { Module } from "@nestjs/common";
import { VerificationModule } from "@/features/verification/verification.module";
import { RegisterController } from "./register.controller";
import { RegisterService } from "./register.service";

@Module({
	imports: [VerificationModule],
	controllers: [RegisterController],
	providers: [RegisterService],
})
export class RegisterModule {}
