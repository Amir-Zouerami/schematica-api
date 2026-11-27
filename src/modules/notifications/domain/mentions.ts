/** How a person is written after `@`: their name without spaces. */
export function mentionHandle(displayName: string): string {
	return displayName.replace(/\s+/gu, '').toLocaleLowerCase();
}

export function mentionedHandles(text: string): ReadonlySet<string> {
	const found = text.matchAll(/(?:^|\s)@([\p{L}\p{M}\p{N}_.\-\u200c]+)/gu);
	// Sentence punctuation after a name is not part of it.
	return new Set(
		[...found].map((match) => mentionHandle((match[1] ?? '').replace(/[.\-]+$/u, ''))),
	);
}
