import type { Transporter } from 'nodemailer';

import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';

import type { MailSender, OutgoingMail } from '@/shared/application/types/mail-sender.interface';

import { EnvService } from '../config/env.service';

/** Sends through the SMTP server named in the configuration, if one is. */
@Injectable()
export class SmtpMailSender implements MailSender {
	private transport: Transporter | null = null;

	constructor(private readonly env: EnvService) {}

	get enabled(): boolean {
		return this.env.smtpHost !== '' && this.env.mailFrom !== '';
	}

	async send(mail: OutgoingMail): Promise<void> {
		if (!this.enabled) throw new Error('No mail server is configured.');
		this.transport ??= createTransport({
			host: this.env.smtpHost,
			port: this.env.smtpPort,
			secure: this.env.smtpSecure,
			// With a password to protect, a server that offers no encryption is refused rather
			// than believed: anyone on the way can remove the offer.
			...(this.env.smtpUser === ''
				? {}
				: {
						auth: { user: this.env.smtpUser, pass: this.env.smtpPassword },
						requireTLS: !this.env.smtpSecure,
					}),
			// A mail server that hangs must not hold a registration open for long.
			connectionTimeout: 10_000,
			greetingTimeout: 10_000,
			socketTimeout: 20_000,
		});
		await this.transport.sendMail({
			from: this.env.mailFrom,
			to: mail.to,
			subject: mail.subject,
			text: mail.text,
		});
	}
}
