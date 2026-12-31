import { execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	compressedWasmFilename,
	compressWasmFile,
	sha256File,
	sha256GzipPayload,
	validateManifest
} from './wasm-manifest-lib.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST_PATH = path.join(ROOT_DIR, 'wasm-manifest.json');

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

/**
 * Ensure no entry in a tar archive escapes the target directory.
 * @param {string} archivePath
 */
function assertSafeTarEntries(archivePath) {
	const listing = execFileSync('tar', ['-tzf', archivePath], { encoding: 'utf8' });
	for (const rawLine of listing.split('\n')) {
		const entryName = rawLine.trim();
		if (!entryName) continue;
		const normalized = path.posix.normalize(entryName);
		if (
			normalized.startsWith('/') ||
			normalized.startsWith('../') ||
			normalized === '..' ||
			normalized.includes('/../')
		) {
			throw new Error(`Unsafe path "${entryName}" rejected in archive ${archivePath}.`);
		}
	}
}

async function main() {
	const rawText = await readFile(MANIFEST_PATH, 'utf8');
	const manifest = validateManifest(JSON.parse(rawText), ROOT_DIR);

	for (const [slug, entry] of Object.entries(manifest.artifacts)) {
		const targetDir = path.resolve(ROOT_DIR, entry.targetDir);
		const jsPath = path.join(targetDir, entry.entryJs);
		const wasmPath = path.join(targetDir, entry.wasmFile);
		const gzipFile = compressedWasmFilename(entry.wasmFile);
		const gzipPath = path.join(targetDir, gzipFile);

		if (entry.releaseUrl !== null && entry.archiveSha256 !== null) {
			const cachedSha = (await exists(gzipPath))
				? await sha256GzipPayload(gzipPath).catch(() => null)
				: null;
			const alreadyValid =
				(await exists(jsPath)) && !(await exists(wasmPath)) && cachedSha === entry.wasmSha256;

			if (alreadyValid) {
				console.log(
					`[${slug}] Local ${gzipFile} matches pinned SHA-256 (${entry.wasmSha256.slice(0, 12)}...).`
				);
				continue;
			}

			console.log(`[${slug}] Downloading ${entry.releaseUrl}...`);
			const tmpDir = await mkdtemp(path.join(os.tmpdir(), `wasm-${slug}-`));
			const archivePath = path.join(tmpDir, 'artifact.tar.gz');

			try {
				const response = await fetch(entry.releaseUrl);
				if (!response.ok) {
					throw new Error(`HTTP ${response.status} fetching ${entry.releaseUrl}`);
				}
				const buffer = Buffer.from(await response.arrayBuffer());
				await writeFile(archivePath, buffer);

				const actualArchiveSha = await sha256File(archivePath);
				if (actualArchiveSha !== entry.archiveSha256) {
					throw new Error(
						`Archive SHA-256 mismatch for ${slug}: expected ${entry.archiveSha256}, got ${actualArchiveSha}`
					);
				}

				assertSafeTarEntries(archivePath);
				await mkdir(targetDir, { recursive: true });
				execFileSync('tar', ['-xzf', archivePath, '--no-same-owner', '-C', targetDir], {
					stdio: 'inherit'
				});
			} finally {
				await rm(tmpDir, { recursive: true, force: true });
			}
		}

		if (await exists(wasmPath)) {
			const actualRawSha = await sha256File(wasmPath);
			if (actualRawSha !== entry.wasmSha256) {
				throw new Error(
					`[${slug}] WASM SHA-256 mismatch: expected ${entry.wasmSha256}, got ${actualRawSha}`
				);
			}
			console.log(`[${slug}] Compressing ${entry.wasmFile} -> ${gzipFile}...`);
			await compressWasmFile(wasmPath, gzipPath);
			await unlink(wasmPath);
		}

		if (!(await exists(jsPath))) {
			throw new Error(`[${slug}] Missing JS bindings at ${entry.targetDir}/${entry.entryJs}`);
		}
		if (!(await exists(gzipPath))) {
			throw new Error(`[${slug}] Missing compressed WASM binary at ${entry.targetDir}/${gzipFile}`);
		}

		const actualWasmSha = await sha256GzipPayload(gzipPath);
		if (actualWasmSha !== entry.wasmSha256) {
			throw new Error(
				`[${slug}] WASM SHA-256 mismatch: expected ${entry.wasmSha256}, got ${actualWasmSha}`
			);
		}
		console.log(`[${slug}] Verified ${gzipFile} (sha256=${actualWasmSha.slice(0, 12)}...).`);
	}
}

main().catch((error) => {
	console.error('WASM verification failed:', error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
