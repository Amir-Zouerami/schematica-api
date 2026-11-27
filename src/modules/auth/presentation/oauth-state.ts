import { timingSafeEqual } from 'node:crypto';

export const stateCookie = 'schematica_oauth_state';

/** The state cookie ties the callback to the browser that started the flow. */
export function matchesStateCookie(cookieHeader: string | undefined, state: string): boolean {
	const stored = cookieHeader
		?.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${stateCookie}=`))
		?.slice(stateCookie.length + 1);
	if (stored === undefined || state === '') return false;
	const expected = Buffer.from(stored);
	const received = Buffer.from(state);
	return expected.length === received.length && timingSafeEqual(expected, received);
}
