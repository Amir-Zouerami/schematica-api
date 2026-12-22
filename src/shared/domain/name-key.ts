/** What makes two names the same: the same letters, whatever their case or surrounding spaces. */
export function nameKey(name: string): string {
	return name.trim().toLocaleLowerCase();
}
