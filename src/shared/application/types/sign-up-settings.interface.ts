/** Which ways a person may create their own account. Administrators can always create one. */
export interface SignUpSettings {
	/** With an email address and a password. */
	readonly password: boolean;
	/** By signing in through GitLab for the first time. */
	readonly external: boolean;
}
