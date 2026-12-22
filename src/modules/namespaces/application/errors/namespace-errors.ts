import { ApplicationError } from '@/shared/application/application-error';

export function namespaceNameTaken(name: string): ApplicationError {
	return new ApplicationError(
		'RESOURCE_CONFLICT',
		`A namespace named "${name}" already exists. Choose a different name.`,
	);
}
