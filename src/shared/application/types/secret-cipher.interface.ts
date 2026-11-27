/** Protects values that must be readable again, such as environment secrets, while at rest. */
export interface SecretCipher {
	encrypt(plainText: string): string;
	/** Throws when the value was altered or was encrypted with another key. */
	decrypt(stored: string): string;
}
