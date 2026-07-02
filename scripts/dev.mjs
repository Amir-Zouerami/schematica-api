import { spawn, spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const distMainPath = 'dist/main.js';
const buildInfoPaths = ['tsconfig.tsbuildinfo', 'tsconfig.build.tsbuildinfo'];

rmSync('dist', { recursive: true, force: true });
for (const buildInfoPath of buildInfoPaths) {
	rmSync(buildInfoPath, { force: true });
}

const processes = new Set();
let appProcess = null;
let isShuttingDown = false;
let restartTimer = null;

function spawnProcess(command, args, options = {}) {
	const child = spawn(command, args, {
		stdio: options.stdio ?? 'inherit',
		shell: process.platform === 'win32',
	});

	processes.add(child);
	child.on('exit', () => {
		processes.delete(child);
	});

	return child;
}

function stopApp() {
	if (!appProcess) {
		return;
	}

	appProcess.kill('SIGTERM');
	processes.delete(appProcess);
	appProcess = null;
}

/**
 * The TypeScript watch compiler can emit entry files before nested modules. The dev runner waits
 * for a completed zero-error watch cycle before starting Node, which avoids runtime imports racing
 * against partially emitted output.
 */
function scheduleAppRestart() {
	if (!existsSync(distMainPath) || isShuttingDown) {
		return;
	}

	const rewriteResult = spawnSync('node', ['scripts/rewrite-dist-aliases.mjs'], {
		stdio: 'inherit',
		shell: process.platform === 'win32',
	});
	if (rewriteResult.status !== 0) {
		console.error('Failed to rewrite compiled @/ path aliases; keeping the app stopped.');
		return;
	}

	if (restartTimer) {
		clearTimeout(restartTimer);
	}

	restartTimer = setTimeout(() => {
		stopApp();
		appProcess = spawnProcess('node', [distMainPath]);
	}, 150);
}

function shutdown(exitCode = 0) {
	if (isShuttingDown) {
		return;
	}

	isShuttingDown = true;

	if (restartTimer) {
		clearTimeout(restartTimer);
	}

	for (const child of processes) {
		child.kill('SIGTERM');
	}

	setTimeout(() => process.exit(exitCode), 100).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('uncaughtException', (error) => {
	console.error(error);
	shutdown(1);
});

const compiler = spawnProcess(
	'tsc',
	['-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'],
	{ stdio: ['ignore', 'pipe', 'pipe'] },
);

compiler.stdout.setEncoding('utf8');
compiler.stderr.setEncoding('utf8');

compiler.stdout.on('data', (chunk) => {
	process.stdout.write(chunk);

	if (chunk.includes('Found 0 errors. Watching for file changes.')) {
		scheduleAppRestart();
	}
});

compiler.stderr.on('data', (chunk) => {
	process.stderr.write(chunk);
});

compiler.on('exit', (code) => {
	if (!isShuttingDown && code !== 0) {
		shutdown(code ?? 1);
	}
});
