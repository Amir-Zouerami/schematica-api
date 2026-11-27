/** A bundled OpenAPI document that is offered to accounts as a ready-made project. */
export interface SampleProject {
	readonly name: string;
	readonly description: string;
	/** The OpenAPI document as JSON text, imported exactly like an uploaded file. */
	readonly content: string;
}
