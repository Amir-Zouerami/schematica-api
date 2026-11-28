import { Module } from '@nestjs/common';

import { MAIL_SENDER } from '@/shared/application/tokens/mail-sender.token';

import { EnvModule } from '../config/env.module';
import { SmtpMailSender } from './smtp-mail-sender';

@Module({
	imports: [EnvModule],
	providers: [{ provide: MAIL_SENDER, useClass: SmtpMailSender }],
	exports: [MAIL_SENDER],
})
export class MailModule {}
