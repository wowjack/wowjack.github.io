import { execFileSync } from 'node:child_process';
import { access, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	compressedWasmFilename,
	compressWasmFile,
	decompressGzipFile,
	sha256File,
	validateManifest
} from './wasm-manifest-lib.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT_DIR, 'wasm-manifest.json');

/**
 * @param {number} bytes
 * @returns {string}
 */
function formatMiB(bytes) {
	return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

/**
 * @param {string} filePath
 * @returns {Promise<boolean>}
 */
async function exists(filePath) {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
}

async function main() {
	const rawText = await readFile(MANIFEST_PATH, 'utf8');
	const manifest = validateManifest(JSON.parse(rawText), ROOT_DIR);

	for (const [slug, entry] of Object.entries(manifest.artifacts)) {
		const wasmPath = path.resolve(ROOT_DIR, entry.targetDir, entry.wasmFile);
		const gzipFile = compressedWasmFilename(entry.wasmFile);
		const gzipPath = path.resolve(ROOT_DIR, entry.targetDir, gzipFile);
		const inTmpPath = `${wasmPath}.in.tmp`;
		const optTmpPath = `${wasmPath}.opt.tmp`;

		try {
			let inputPath = wasmPath;
			if (!(await exists(wasmPath))) {
				if (!(await exists(gzipPath))) {
					throw new Error(
						`Missing WASM binary for ${slug} (expected ${entry.wasmFile} or ${gzipFile}).`
					);
				}
				await decompressGzipFile(gzipPath, inTmpPath);
				inputPath = inTmpPath;
			}

			const beforeStat = await stat(inputPath);
			console.log(`Optimizing ${slug} (${entry.wasmFile}, ${formatMiB(beforeStat.size)})...`);

			execFileSync(
				'wasm-opt',
				['--all-features', '-Oz', '--strip-debug', inputPath, '-o', optTmpPath],
				{
					stdio: 'inherit'
				}
			);

			const afterStat = await stat(optTmpPath);
			const digest = await sha256File(optTmpPath);
			await compressWasmFile(optTmpPath, gzipPath);
			const gzipStat = await stat(gzipPath);

			if (await exists(wasmPath)) {
				await unlink(wasmPath);
			}

			entry.wasmSha256 = digest;

			const reduction = (((beforeStat.size - afterStat.size) / beforeStat.size) * 100).toFixed(1);
			console.log(
				`  -> raw ${formatMiB(afterStat.size)} (-${reduction}%), gzip ${formatMiB(gzipStat.size)}, sha256=${digest.slice(0, 12)}...`
			);
		} finally {
			await unlink(inTmpPath).catch(() => undefined);
			await unlink(optTmpPath).catch(() => undefined);
		}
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
