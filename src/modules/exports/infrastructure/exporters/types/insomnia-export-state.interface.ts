/**
 * Minimal Insomnia v4 export resource graph. Response examples do not have a first-class portable
 * resource in the import format, so Schematica stores them in request descriptions when requested.
 */
export interface InsomniaExportState {
	readonly _type: 'export';
	readonly __export_format: 4;
	readonly __export_date: string;
	readonly __export_source: string;
	readonly resources: readonly InsomniaResourceState[];
}

export type InsomniaResourceState =
	| InsomniaWorkspaceState
	| InsomniaEnvironmentState
	| InsomniaRequestGroupState
	| InsomniaRequestState;

export interface InsomniaWorkspaceState {
	readonly _id: string;
	readonly _type: 'workspace';
	readonly name: string;
	readonly scope: 'collection';
}

export interface InsomniaEnvironmentState {
	readonly _id: string;
	readonly _type: 'environment';
	readonly parentId: string;
	readonly name: string;
	readonly data: Readonly<Record<string, string>>;
}

export interface InsomniaRequestGroupState {
	readonly _id: string;
	readonly _type: 'request_group';
	readonly parentId: string;
	readonly name: string;
}

export interface InsomniaRequestState {
	readonly _id: string;
	readonly _type: 'request';
	readonly parentId: string;
	readonly name: string;
	readonly method: string;
	readonly url: string;
	readonly headers: readonly InsomniaHeaderState[];
	readonly parameters?: readonly InsomniaParameterState[];
	readonly authentication?: InsomniaAuthenticationState;
	readonly body: InsomniaBodyState;
	readonly description: string;
}

export interface InsomniaHeaderState {
	readonly name: string;
	readonly value: string;
	description?: string;
}

export interface InsomniaParameterState {
	readonly name: string;
	readonly value: string;
	description?: string;
}

export type InsomniaAuthenticationState =
	| {
			type: 'bearer';
			token: string;
	  }
	| {
			type: 'basic';
			username: string;
			password: string;
	  }
	| {
			type: 'apikey';
			key: string;
			value: string;
			addTo: 'header' | 'queryParams';
	  };

export interface InsomniaBodyState {
	readonly mimeType?: string;
	readonly text?: string;
	readonly params?: readonly InsomniaBodyParameterState[];
}

export interface InsomniaBodyParameterState {
	readonly name: string;
	readonly value?: string;
	readonly fileName?: string;
	readonly type: 'text' | 'file';
	readonly contentType?: string;
}
