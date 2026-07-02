/**
 * OpenAPI core dependency tokens. Tokens live in the application layer so use-cases can depend on
 * parser/validator/linter ports while infrastructure supplies the concrete implementations.
 */
export const OPENAPI_JSON_PARSER = Symbol('OPENAPI_JSON_PARSER');
export const OPENAPI_YAML_PARSER = Symbol('OPENAPI_YAML_PARSER');
export const OPENAPI_NORMALIZER = Symbol('OPENAPI_NORMALIZER');
export const OPENAPI_STRUCTURAL_VALIDATOR = Symbol('OPENAPI_STRUCTURAL_VALIDATOR');
export const OPENAPI_LINTER = Symbol('OPENAPI_LINTER');
export const OPENAPI_LINT_POLICY_EVALUATOR = Symbol('OPENAPI_LINT_POLICY_EVALUATOR');
