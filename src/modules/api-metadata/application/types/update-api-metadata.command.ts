import type {
	ApiInfoWriteInput,
	ApiSecurityRequirementWriteInput,
	ApiSecuritySchemeWriteInput,
	ApiServerWriteInput,
	ApiTagWriteInput,
} from '@/modules/api-metadata/domain/types/api-metadata-write-input.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Metadata mutation supported by the document metadata editor. */
export type ApiMetadataMutation =
	| { readonly kind: 'update_info'; readonly info: ApiInfoWriteInput }
	| { readonly kind: 'replace_servers'; readonly servers: readonly ApiServerWriteInput[] }
	| { readonly kind: 'upsert_server'; readonly server: ApiServerWriteInput }
	| { readonly kind: 'delete_server'; readonly url: string }
	| { readonly kind: 'replace_tags'; readonly tags: readonly ApiTagWriteInput[] }
	| { readonly kind: 'upsert_tag'; readonly tag: ApiTagWriteInput }
	| { readonly kind: 'delete_tag'; readonly name: string; readonly deleteReferences: boolean }
	| {
			readonly kind: 'upsert_security_scheme';
			readonly securityScheme: ApiSecuritySchemeWriteInput;
	  }
	| {
			readonly kind: 'delete_security_scheme';
			readonly name: string;
			readonly deleteReferences: boolean;
	  }
	| {
			readonly kind: 'replace_global_security';
			readonly requirements: readonly OpenApiJsonObject[];
	  }
	| {
			readonly kind: 'upsert_global_security_requirement';
			readonly requirement: ApiSecurityRequirementWriteInput;
	  }
	| {
			readonly kind: 'delete_global_security_requirement';
			readonly index: number;
	  };

/** Command for changing document-level OpenAPI metadata with optimistic concurrency protection. */
export interface UpdateApiMetadataCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly mutation: ApiMetadataMutation;
}
