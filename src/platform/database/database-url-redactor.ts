/**
 * Redacts secrets from database URLs before they are exposed through diagnostics or logs. SQLite
 * file URLs are returned as-is because they do not carry credentials.
 */
export function redactDatabaseUrl(databaseUrl: string): string | null {
	if (databaseUrl.trim().length === 0) {
		return null;
	}

	if (databaseUrl.startsWith('file:')) {
		return databaseUrl;
	}

	try {
		const url = new URL(databaseUrl);
		if (url.password.length > 0) {
			url.password = '***';
		}
		if (url.username.length > 0) {
			url.username = '***';
		}
		return url.toString();
	} catch {
		return '<invalid-url-redacted>';
	}
}
