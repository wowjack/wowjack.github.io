import { execFileSync } from 'node:child_process';
import { readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256File, validateManifest } from './wasm-manifest-lib.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT_DIR, 'wasm-manifest.json');

function formatMiB(bytes) {
	return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

async function main() {
	const rawText = await readFile(MANIFEST_PATH, 'utf8');
	const manifest = validateManifest(JSON.parse(rawText), ROOT_DIR);

	for (const [slug, entry] of Object.entries(manifest.artifacts)) {
		const wasmPath = path.resolve(ROOT_DIR, entry.targetDir, entry.wasmFile);
		const tmpPath = `${wasmPath}.opt.tmp`;
		const beforeStat = await stat(wasmPath);

		console.log(`Optimizing ${slug} (${entry.wasmFile}, ${formatMiB(beforeStat.size)})...`);
		try {
			execFileSync(
				'wasm-opt',
				['--all-features', '-Oz', '--strip-debug', wasmPath, '-o', tmpPath],
				{
					stdio: 'inherit'
				}
			);
			await rename(tmpPath, wasmPath);
		} catch (error) {
			await unlink(tmpPath).catch(() => undefined);
			throw error;
		}

		const afterStat = await stat(wasmPath);
		const digest = await sha256File(wasmPath);
		entry.wasmSha256 = digest;

		const reduction = (((beforeStat.size - afterStat.size) / beforeStat.size) * 100).toFixed(1);
		console.log(
			`  -> ${formatMiB(afterStat.size)} (-${reduction}%), sha256=${digest.slice(0, 12)}...`
		);
	}

	await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
	console.log('Updated wasm-manifest.json with optimized SHA-256 digests.');
}

main().catch((error) => {
	console.error(
		'Failed to optimize WASM artifacts:',
		error instanceof Error ? error.message : error
	);
	process.exitCode = 1;
});
