import type { AddressInfo } from 'node:net';

import { createServer, type Server } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { SmtpMailSender } from '@/platform/mail/smtp-mail-sender';

/** A mail server that takes passwords but offers no encryption, as after a stripped STARTTLS. */
describe('sending mail', () => {
	let server: Server;
	let port = 0;
	const heard: string[] = [];

	beforeAll(async () => {
		server = createServer((socket) => {
			let inData = false;
			socket.write('220 mail.test\r\n');
			socket.on('data', (chunk) => {
				for (const line of chunk.toString().split('\r\n').filter(Boolean)) {
					heard.push(line);
					if (inData) {
						if (line === '.') {
							inData = false;
							socket.write('250 queued\r\n');
						}
						continue;
					}
					if (line.startsWith('EHLO')) {
						socket.write('250-mail.test\r\n250 AUTH PLAIN LOGIN\r\n');
					} else if (line === 'STARTTLS') socket.write('502 not here\r\n');
					else if (line.startsWith('AUTH')) socket.write('235 ok\r\n');
					else if (line === 'DATA') {
						inData = true;
						socket.write('354 go on\r\n');
					} else if (line === 'QUIT') socket.end('221 bye\r\n');
					else socket.write('250 ok\r\n');
				}
			});
		});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		port = (server.address() as AddressInfo).port;
	});

	afterAll(() => {
		server.close();
	});

	beforeEach(() => {
		heard.length = 0;
	});

	function sender(user: string) {
		const env: Pick<
			EnvService,
			'mailFrom' | 'smtpHost' | 'smtpPassword' | 'smtpPort' | 'smtpSecure' | 'smtpUser'
		> = {
			mailFrom: 'docs@example.com',
			smtpHost: '127.0.0.1',
			smtpPassword: user === '' ? '' : 'secret',
			smtpPort: port,
			smtpSecure: false,
			smtpUser: user,
		};
		return new SmtpMailSender(env as EnvService);
	}

	const mail = { to: 'reader@example.com', subject: 'Hello', text: 'A link.' };

	it('never sends a password over a connection it cannot encrypt', async () => {
		await expect(sender('docs').send(mail)).rejects.toThrow(/STARTTLS/u);
		expect(heard.filter((line) => line.startsWith('AUTH'))).toEqual([]);
	});

	it('still uses a relay that asks for no password', async () => {
		await sender('').send(mail);
		expect(heard).toContain('RCPT TO:<reader@example.com>');
	});
});
