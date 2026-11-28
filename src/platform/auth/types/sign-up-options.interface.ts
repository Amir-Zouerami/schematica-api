/** What the sign-in screen may offer. */
export interface SignUpOptions {
	/** Whether someone may register with an email and a password right now. */
	readonly password: boolean;
	/** True until the first account, the administrator's, exists. */
	readonly firstAccount: boolean;
}
