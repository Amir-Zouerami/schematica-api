#!/usr/bin/env node
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';

const projectRoot = process.cwd();
const distRoot = join(projectRoot, 'dist');
const aliasPrefix = '@/';
const targetExtensions = new Set(['.js', '.d.ts']);
const specifierPattern =
	/(?<prefix>\b(?:require\(|from\s+|import\s*\(\s*))(?<quote>['"])(?<specifier>@\/[^'"]+)(\k<quote>)/gu;

const files = await collectFiles(distRoot);
let rewrittenFiles = 0;
let rewrittenSpecifiers = 0;

for (const filePath of files) {
	const original = await readFile(filePath, 'utf8');
	let replacementCount = 0;
	const rewritten = original.replace(specifierPattern, (match, prefix, quote, specifier) => {
		const sourceRelativePath = specifier.slice(aliasPrefix.length);
		const targetPath = join(distRoot, sourceRelativePath);
		const relativeSpecifier = toModuleSpecifier(relative(dirname(filePath), targetPath));
		replacementCount += 1;
		return `${prefix}${quote}${relativeSpecifier}${quote}`;
	});

	if (rewritten === original) continue;
	await writeFile(filePath, rewritten);
	rewrittenFiles += 1;
	rewrittenSpecifiers += replacementCount;
}

console.log(
	`Rewrote ${rewrittenSpecifiers} @/ alias import${rewrittenSpecifiers === 1 ? '' : 's'} in ${rewrittenFiles} dist file${rewrittenFiles === 1 ? '' : 's'}.`,
);

async function collectFiles(directory) {
	const discoveredFiles = [];
	await walk(directory, discoveredFiles);
	return discoveredFiles;
}

async function walk(directory, discoveredFiles) {
	let entries;
	try {
		entries = await readdir(directory);
	} catch (error) {
		if (isNodeErrorWithCode(error, 'ENOENT')) return;
		throw error;
	}

	for (const entry of entries) {
		const path = join(directory, entry);
		const fileStat = await stat(path);
		if (fileStat.isDirectory()) {
			await walk(path, discoveredFiles);
			continue;
		}

		if (targetExtensions.has(getExtension(path))) {
			discoveredFiles.push(path);
		}
	}
}

function toModuleSpecifier(relativePath) {
	const normalizedPath = relativePath.split(sep).join('/');
	return normalizedPath.startsWith('.') ? normalizedPath : `./${normalizedPath}`;
}

function getExtension(path) {
	if (path.endsWith('.d.ts')) return '.d.ts';
	if (path.endsWith('.js')) return '.js';
	return '';
}

function isNodeErrorWithCode(error, code) {
	return error instanceof Error && 'code' in error && error.code === code;
}
