import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Builds a minimal but realistic OpenAPI document used by editor/import/export tests. The fixture
 * includes a path parameter, request body, response content, and components so mutation tests can
 * assert that unrelated OpenAPI branches are preserved.
 */
export function createOpenApiDocumentFixture(): OpenApiJsonObject {
	return {
		openapi: '3.1.0',
		info: {
			title: 'Fixture API',
			version: '1.0.0',
		},
		paths: {
			'/users/{id}': {
				get: {
					operationId: 'getUser',
					summary: 'Get user',
					parameters: [
						{
							name: 'id',
							in: 'path',
							required: true,
							schema: { type: 'string' },
						},
					],
					responses: {
						'200': {
							description: 'User found',
							content: {
								'application/json': {
									schema: { $ref: '#/components/schemas/User' },
								},
							},
						},
					},
				},
			},
			'/users': {
				post: {
					operationId: 'createUser',
					requestBody: {
						required: true,
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/UserCreate' },
							},
						},
					},
					responses: {
						'201': {
							description: 'User created',
						},
					},
				},
			},
		},
		components: {
			schemas: {
				User: {
					type: 'object',
					properties: {
						id: { type: 'string' },
						name: { type: 'string' },
					},
					required: ['id', 'name'],
				},
			},
		},
	};
}

/** Builds a fixture with multiple same-status response examples for import/export regression tests. */
export function createOpenApiDocumentWithResponseExamplesFixture(): OpenApiJsonObject {
	return {
		openapi: '3.1.0',
		info: {
			title: 'Fixture API',
			version: '1.0.0',
		},
		paths: {
			'/users/{id}': {
				get: {
					operationId: 'getUser',
					summary: 'Get user',
					parameters: [
						{
							name: 'id',
							in: 'path',
							required: true,
							schema: { type: 'string' },
						},
					],
					responses: {
						'200': {
							description: 'User found',
							content: {
								'application/json': {
									schema: { $ref: '#/components/schemas/User' },
									examples: {
										'success-user': { value: { id: '1', name: 'Amir' } },
									},
								},
							},
						},
						'404': {
							description: 'User missing',
							content: {
								'application/json': {
									examples: {
										'missing-user': { value: { code: 'USER_NOT_FOUND' } },
										'deleted-user': { value: { code: 'USER_DELETED' } },
									},
								},
							},
						},
					},
				},
			},
		},
		components: {
			schemas: {
				User: {
					type: 'object',
					properties: {
						id: { type: 'string' },
						name: { type: 'string' },
					},
					required: ['id', 'name'],
				},
			},
		},
	};
}

/**
 * Builds a high-density OpenAPI 3.1 fixture for backend-alpha import/export contract tests. It
 * intentionally mixes Persian and English text, root security, shared path-item fields, callbacks,
 * webhooks, reusable component sections, response examples, request examples, and multipart encoding
 * so round-trip tests catch accidental data loss before the frontend rewrite consumes these APIs.
 */
export function createOpenApi31RoundTripFixture(): OpenApiJsonObject {
	return {
		openapi: '3.1.0',
		info: {
			title: 'Schematica فارسی API',
			version: '2026.07',
			description: 'Mixed Persian/English contract برای تست round-trip',
			'x-schematica-info': { owner: 'backend-alpha' },
		},
		servers: [
			{ url: 'https://api.example.com/v1', description: 'Production سرور' },
			{ url: 'https://{tenant}.example.com', variables: { tenant: { default: 'demo' } } },
		],
		tags: [{ name: 'users', description: 'کاربران / Users' }],
		security: [{ bearerAuth: [] }],
		paths: {
			'/users/{userId}/profile': {
				summary: 'Shared profile path summary',
				description: 'توضیح مسیر مشترک',
				parameters: [
					{
						name: 'X-Trace-Id',
						in: 'header',
						description: 'شناسه رهگیری',
						schema: { type: 'string' },
						example: 'trace-123',
					},
				],
				servers: [{ url: 'https://profiles.example.com' }],
				post: {
					operationId: 'updateUserProfile',
					summary: 'Update user profile / ویرایش پروفایل',
					tags: ['users'],
					security: [{ apiKeyAuth: [] }],
					parameters: [
						{
							name: 'userId',
							in: 'path',
							required: true,
							schema: { type: 'string' },
							example: 'user-1',
						},
						{
							name: 'lang',
							in: 'query',
							schema: { type: 'string' },
							examples: {
								fa: { value: 'fa', summary: 'فارسی' },
							},
						},
					],
					requestBody: {
						required: true,
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/ProfileUpdate' },
								examples: {
									persian: {
										summary: 'نمونه فارسی',
										value: { name: 'امیر', bio: 'Backend rewrite' },
									},
								},
							},
							'multipart/form-data': {
								schema: {
									type: 'object',
									properties: {
										avatar: { type: 'string', format: 'binary' },
										metadata: { type: 'string' },
									},
								},
								encoding: {
									avatar: { contentType: 'image/png' },
									metadata: { contentType: 'application/json' },
								},
								example: { avatar: '', metadata: '{"name":"امیر"}' },
							},
						},
					},
					responses: {
						'200': {
							description: 'Profile updated',
							headers: {
								ETag: {
									description: 'Next document tag',
									schema: { type: 'string' },
								},
							},
							content: {
								'application/json': {
									schema: { $ref: '#/components/schemas/Profile' },
									examples: {
										updated: { value: { id: 'user-1', name: 'امیر' } },
										minimal: { value: { id: 'user-1' } },
									},
								},
							},
							links: {
								GetProfile: {
									operationId: 'getUserProfile',
									parameters: { userId: '$response.body#/id' },
								},
							},
						},
						'400': {
							description: 'Validation failed',
							content: {
								'application/json': {
									examples: {
										invalidName: { value: { code: 'INVALID_NAME' } },
										missingAvatar: { value: { code: 'MISSING_AVATAR' } },
									},
								},
							},
						},
					},
					callbacks: {
						onProfileUpdated: {
							'{$request.body#/callbackUrl}': {
								post: {
									summary: 'Callback with runtime expression',
									responses: { '204': { description: 'Accepted' } },
								},
							},
						},
					},
					'x-schematica-operation-note': 'حفظ vendor extension',
				},
			},
		},
		webhooks: {
			'profile.updated': {
				post: {
					summary: 'Profile updated webhook',
					requestBody: {
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/Profile' },
							},
						},
					},
					responses: { '202': { description: 'Received' } },
				},
			},
		},
		components: {
			schemas: {
				Profile: {
					type: 'object',
					properties: {
						id: { type: 'string' },
						name: { type: 'string' },
						bio: { type: 'string' },
					},
					required: ['id'],
				},
				ProfileUpdate: {
					type: 'object',
					properties: {
						name: { type: 'string' },
						bio: { type: 'string' },
					},
				},
			},
			examples: {
				PersianProfile: { value: { id: 'user-1', name: 'امیر' } },
			},
			requestBodies: {
				ProfileUpload: {
					content: {
						'multipart/form-data': {
							schema: { $ref: '#/components/schemas/ProfileUpdate' },
						},
					},
				},
			},
			responses: {
				ProfileResponse: {
					description: 'Reusable profile response',
					content: {
						'application/json': { schema: { $ref: '#/components/schemas/Profile' } },
					},
				},
			},
			headers: {
				RequestId: { schema: { type: 'string' } },
			},
			links: {
				ProfileLink: { operationId: 'getUserProfile' },
			},
			callbacks: {
				ReusableCallback: {
					'{$request.body#/callbackUrl}': {
						post: { responses: { '204': { description: 'Accepted' } } },
					},
				},
			},
			pathItems: {
				ProfilePath: {
					get: { responses: { '200': { description: 'Reusable path item' } } },
				},
			},
			securitySchemes: {
				bearerAuth: { type: 'http', scheme: 'bearer' },
				apiKeyAuth: { type: 'apiKey', name: 'X-API-Key', in: 'header' },
			},
		},
		'x-schematica-root-note': 'ریشه سند باید حفظ شود',
	};
}

/** Reads a JSON object from a fixture while keeping tests free of unsafe casts and `any`. */
export function readFixtureObject(value: OpenApiJsonValue | undefined): OpenApiJsonObject {
	if (!isJsonObject(value)) {
		throw new Error('Expected fixture value to be a JSON object.');
	}

	return value;
}

function isJsonObject(value: OpenApiJsonValue | undefined): value is OpenApiJsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads a JSON array from a fixture while keeping tests explicit about the expected shape. */
export function readFixtureArray(value: OpenApiJsonValue | undefined): readonly OpenApiJsonValue[] {
	if (!Array.isArray(value)) {
		throw new Error('Expected fixture value to be a JSON array.');
	}

	return value;
}
