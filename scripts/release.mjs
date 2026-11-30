#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const supportedArtifacts = new Set(['source', 'binary']);
const root = process.cwd();
const args = new Map(
	process.argv.slice(2).map((arg) => {
		const [key, value = 'true'] = arg.replace(/^--/, '').split('=');
		return [key, value];
	}),
);
const artifact = args.get('artifact') ?? 'source';

if (!supportedArtifacts.has(artifact)) {
	console.error(`Unsupported release artifact "${artifact}". Expected source or binary.`);
	process.exit(1);
}

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const releaseRoot = join(root, 'release');
const artifactRoot = join(releaseRoot, `schematica-api-${packageJson.version}-${artifact}`);

rmSync(artifactRoot, { recursive: true, force: true });
mkdirSync(artifactRoot, { recursive: true });

copyIfExists(join(root, 'public'), join(artifactRoot, 'public'));
copyIfExists(join(root, '.env.example'), join(artifactRoot, '.env.example'));
copyIfExists(join(root, 'LICENSE'), join(artifactRoot, 'LICENSE'));
copyIfExists(join(root, 'README.md'), join(artifactRoot, 'README.md'));
copyIfExists(join(root, 'THIRD_PARTY_NOTICES.md'), join(artifactRoot, 'THIRD_PARTY_NOTICES.md'));

if (artifact === 'binary') {
	const binaryName = process.platform === 'win32' ? 'schematica-api.exe' : 'schematica-api';
	const binaryPath = join(artifactRoot, binaryName);
	const result = spawnSync(
		'bun',
		['build', './dist/main.js', '--compile', '--outfile', binaryPath],
		{
			cwd: root,
			stdio: 'inherit',
		},
	);
	if (result.status !== 0) {
		process.exit(result.status ?? 1);
	}
} else {
	copyIfExists(join(root, 'dist'), join(artifactRoot, 'dist'));
	copyIfExists(join(root, 'package.json'), join(artifactRoot, 'package.json'));
	copyIfExists(join(root, 'bun.lock'), join(artifactRoot, 'bun.lock'));
	copyIfExists(join(root, 'bunfig.toml'), join(artifactRoot, 'bunfig.toml'));
}

const manifest = {
	name: packageJson.name,
	version: packageJson.version,
	artifactKind: artifact,
	buildTime: new Date().toISOString(),
	commitSha: resolveGitCommit(),
	publicAssetsDirectory: './public',
	stateDirectory: './data/state',
	uploadsDirectory: './data/uploads',
	logsDirectory: './data/logs',
};

writeFileSync(
	join(artifactRoot, 'release-manifest.json'),
	`${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`Release artifact created at ${artifactRoot}`);

function copyIfExists(source, destination) {
	if (!existsSync(source)) return;
	cpSync(source, destination, { recursive: true });
}

function resolveGitCommit() {
	const result = spawnSync('git', ['rev-parse', '--short=12', 'HEAD'], {
		cwd: root,
		encoding: 'utf8',
	});
	if (result.status !== 0) return null;
	const commit = result.stdout.trim();
	return commit.length > 0 ? commit : null;
}
