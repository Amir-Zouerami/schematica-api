export interface OutgoingMail {
	readonly to: string;
	readonly subject: string;
	/** Plain text. */
	readonly text: string;
}

export interface MailSender {
	/** False when the server has no mail server to send through. */
	readonly enabled: boolean;
	send(mail: OutgoingMail): Promise<void>;
}
