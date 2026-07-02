#!/usr/bin/env node
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const projectRoot = process.cwd();
const sourceRoots = ['src', 'test'];
const allowedInMemoryRepositoryPaths = new Set([
	'src/modules/collaboration/infrastructure/in-memory-collaboration.repository.ts',
]);
const allowedJsonStoreImportPatterns = [
	/^src\/platform\/persistence\//u,
	/^src\/platform\/auth\/repositories\//u,
	/^src\/modules\/[^/]+\/infrastructure\/repositories\//u,
];

const tsFiles = await collectFiles(sourceRoots, (filePath) => filePath.endsWith('.ts'));
const mjsFiles = await collectFiles(['scripts'], (filePath) => filePath.endsWith('.mjs'));
const violations = [];

await checkTsconfigPathAlias();

for (const filePath of [...tsFiles, ...mjsFiles]) {
	const normalizedPath = normalizePath(filePath);
	const content = await readFile(join(projectRoot, filePath), 'utf8');
	checkUnsafeAny(normalizedPath, content);
	checkJSDocNoise(normalizedPath, content);
	checkLayerImports(normalizedPath, content);
	checkDeepRelativeImports(normalizedPath, content);
	checkJsonStoreImports(normalizedPath, content);
	checkInMemoryRepositories(normalizedPath);
	checkFeatureModuleImports(normalizedPath, content);
}

if (violations.length > 0) {
	console.error('Architecture check failed:');
	for (const violation of violations) {
		console.error(`- ${violation}`);
	}
	process.exit(1);
}

console.log('Architecture check passed.');

async function checkTsconfigPathAlias() {
	const configPath = join(projectRoot, 'tsconfig.json');
	let config;
	try {
		config = JSON.parse(await readFile(configPath, 'utf8'));
	} catch (error) {
		violations.push(
			`tsconfig.json: failed to parse project TypeScript config: ${String(error)}`,
		);
		return;
	}

	const aliasTargets = config?.compilerOptions?.paths?.['@/*'];
	if (!Array.isArray(aliasTargets) || aliasTargets.length !== 1) {
		violations.push('tsconfig.json: compilerOptions.paths must define exactly one @/* target.');
		return;
	}

	if (aliasTargets[0] !== './src/*') {
		violations.push(
			'tsconfig.json: @/* must target ./src/* so Bun can resolve the alias without baseUrl.',
		);
	}
}

async function collectFiles(roots, predicate) {
	const files = [];
	for (const root of roots) {
		try {
			await walk(root, files, predicate);
		} catch (error) {
			if (!isNodeErrorWithCode(error, 'ENOENT')) throw error;
		}
	}
	return files;
}

async function walk(directory, files, predicate) {
	const entries = await readdir(join(projectRoot, directory));
	for (const entry of entries) {
		if (
			entry === 'node_modules' ||
			entry === 'dist' ||
			entry === 'release' ||
			entry === 'coverage'
		) {
			continue;
		}

		const path = join(directory, entry);
		const fileStat = await stat(join(projectRoot, path));
		if (fileStat.isDirectory()) {
			await walk(path, files, predicate);
			continue;
		}

		if (predicate(path)) files.push(path);
	}
}

function checkUnsafeAny(filePath, content) {
	const unsafePatterns = [
		/:\s*any\b/u,
		/\bas\s+any\b/u,
		/<\s*any\s*>/u,
		/\bArray\s*<\s*any\s*>/u,
		/\bRecord\s*<[^>]*\bany\b[^>]*>/u,
	];

	for (const pattern of unsafePatterns) {
		if (pattern.test(content)) {
			violations.push(`${filePath}: unsafe TypeScript any usage is not allowed.`);
			return;
		}
	}
}

function checkJSDocNoise(filePath, content) {
	const noisyTag = /@(param|arg|argument|return|returns|throws)\b/u;
	if (noisyTag.test(content)) {
		violations.push(
			`${filePath}: noisy JSDoc tags are not allowed; explain business logic instead.`,
		);
	}
}

function checkLayerImports(filePath, content) {
	if (!/^src\/modules\/[^/]+\/(application|domain)\//u.test(filePath)) return;
	if (
		/from\s+['"](?:[^'"]*\/infrastructure|@\/modules\/[^'"]*\/infrastructure)(\/|['"])/u.test(
			content,
		)
	) {
		violations.push(
			`${filePath}: application/domain code must not import infrastructure adapters.`,
		);
	}
}

function checkDeepRelativeImports(filePath, content) {
	if (!/\.(?:ts|mjs)$/u.test(filePath)) return;
	const deepRelativeImportPattern =
		/(?:from\s+|import\s*(?:\(|)|require\(|vi\.mock\(\s*)['"]\.\.\/\.\.\//u;
	if (!deepRelativeImportPattern.test(content)) return;
	violations.push(
		`${filePath}: imports may use ./ or ../ only; use @/ aliases instead of multi-parent relative paths.`,
	);
}

function checkJsonStoreImports(filePath, content) {
	if (!filePath.startsWith('src/')) return;
	if (!content.includes('json-file-store.service')) return;
	if (allowedJsonStoreImportPatterns.some((pattern) => pattern.test(filePath))) return;
	violations.push(
		`${filePath}: JsonFileStoreService may only be imported by persistence-owned adapters.`,
	);
}

function checkInMemoryRepositories(filePath) {
	if (!filePath.includes('/infrastructure/')) return;
	if (!filePath.includes('/in-memory-')) return;
	if (allowedInMemoryRepositoryPaths.has(filePath)) return;
	violations.push(
		`${filePath}: stale in-memory repositories are not allowed outside collaboration state.`,
	);
}

function checkFeatureModuleImports(filePath, content) {
	if (!filePath.startsWith('src/modules/') || !filePath.endsWith('.module.ts')) return;
	const forbiddenRouteModuleImports = [
		{
			moduleName: 'ProjectsModule',
			importPaths: ['../projects/projects.module', '@/modules/projects/projects.module'],
		},
		{
			moduleName: 'ApiDocumentsModule',
			importPaths: [
				'../api-documents/api-documents.module',
				'@/modules/api-documents/api-documents.module',
			],
		},
		{
			moduleName: 'ImportsModule',
			importPaths: ['../imports/imports.module', '@/modules/imports/imports.module'],
		},
		{
			moduleName: 'ApiEnvironmentsModule',
			importPaths: [
				'../api-environments/api-environments.module',
				'@/modules/api-environments/api-environments.module',
			],
		},
	];

	for (const forbidden of forbiddenRouteModuleImports) {
		if (forbidden.importPaths.some((importPath) => content.includes(importPath))) {
			violations.push(
				`${filePath}: import persistence modules instead of ${forbidden.moduleName} to avoid feature-route cycles.`,
			);
		}
	}
}

function normalizePath(filePath) {
	return relative(projectRoot, join(projectRoot, filePath)).split(sep).join('/');
}

function isNodeErrorWithCode(error, code) {
	return error instanceof Error && 'code' in error && error.code === code;
}
