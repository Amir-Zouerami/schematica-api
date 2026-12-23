import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';

import { WriteNamespaceDto } from '@/modules/namespaces/presentation/dto/namespace.dto';
import { CreateProjectDto } from '@/modules/projects/presentation/dto/create-project.dto';
import { ListProjectsQueryDto } from '@/modules/projects/presentation/dto/list-projects-query.dto';
import { describeValidationErrors } from '@/platform/http/validation-messages';

const id = '00000000-0000-4000-8000-000000000001';

async function problems<T extends object>(type: new () => T, plain: object): Promise<string[]> {
	return describeValidationErrors(await validate(plainToInstance(type, plain)));
}

describe('describing what is wrong with a request', () => {
	it('says a field is required when it is missing, and not that it is not text', async () => {
		expect(await problems(CreateProjectDto, {})).toEqual([
			'namespaceId is required',
			'name is required',
		]);
	});

	it('says what a value that is there should be instead', async () => {
		expect(
			await problems(CreateProjectDto, {
				namespaceId: 'x',
				name: 'x'.repeat(121),
				description: 5,
			}),
		).toEqual([
			'namespaceId must be a valid id',
			'name is too long: at most 120 characters',
			'description must be text',
		]);
	});

	it('reports the kind of a value of the wrong kind, not limits written for the right one', async () => {
		expect(await problems(CreateProjectDto, { namespaceId: id, name: 5 })).toEqual([
			'name must be text',
		]);
		expect(await problems(CreateProjectDto, { namespaceId: id, name: null })).toEqual([
			'name must be text',
		]);
	});

	it('says a name that is empty is required', async () => {
		expect(await problems(CreateProjectDto, { namespaceId: id, name: '' })).toEqual([
			'name is required',
		]);
	});

	it('words lists and fixed choices', async () => {
		expect(
			await problems(WriteNamespaceDto, {
				members: [
					{ userId: 'x', role: 'viewer' },
					{ userId: id, role: 'boss' },
				],
				teams: 'all',
			}),
		).toEqual([
			'members[0].userId must be a valid id',
			'members[1].role must be one of the following values: owner, editor, viewer',
			'teams must be a list',
		]);
	});

	it('words an entry of a list of ids, with the full path of the list', async () => {
		expect(await problems(WriteNamespaceDto, { members: 'x' })).toEqual([
			'members must be a list',
		]);
		expect(
			describeValidationErrors([
				{
					property: 'inner',
					value: ['x'],
					constraints: { isUuid: 'each value in inner must be a UUID' },
					children: [],
				},
			]),
		).toEqual(['every entry of inner must be a valid id']);
	});

	it('words whole numbers and their limits', async () => {
		expect(await problems(ListProjectsQueryDto, { page: '1.5', pageSize: '500' })).toEqual([
			'page must be a whole number',
			'pageSize must not be greater than 100',
		]);
	});

	it('gives the whole path of a field inside a list', async () => {
		expect(
			await problems(CreateProjectDto, {
				namespaceId: id,
				name: 'ok',
				links: [
					{ name: 'Wiki', url: 'https://wiki.example.com' },
					{ url: 'https://x.test' },
				],
			}),
		).toEqual(['links[1].name is required']);
	});
});
