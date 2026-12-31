import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { open, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { constants as zlibConstants, createGunzip, createGzip } from 'node:zlib';

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
const ALLOWED_RELEASE_HOSTS = new Set(['github.com', 'objects.githubusercontent.com']);

/**
 * Return the gzip-compressed filename for a raw WASM filename.
 * @param {string} wasmFile
 * @returns {string}
 */
export function compressedWasmFilename(wasmFile) {
	return `${wasmFile}.gz`;
}

/**
 * Compute the hex-encoded SHA-256 digest of a file on disk.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
export async function sha256File(filePath) {
	const hash = createHash('sha256');
	const stream = createReadStream(filePath);
	for await (const chunk of stream) {
		hash.update(chunk);
	}
	return hash.digest('hex');
}

/**
 * Decompress a `.gz` file on the fly and return the hex-encoded SHA-256 digest
 * of its uncompressed payload.
 * @param {string} gzipFilePath
 * @returns {Promise<string>}
 */
export async function sha256GzipPayload(gzipFilePath) {
	const hash = createHash('sha256');
	await pipeline(createReadStream(gzipFilePath), createGunzip(), async (source) => {
		for await (const chunk of source) {
			hash.update(chunk);
		}
	});
	return hash.digest('hex');
}

/**
 * Deterministically gzip-compress a WASM file at maximum compression level (`-9`)
 * with a zeroed mtime and normalized UNIX OS header byte (`0x03`).
 * @param {string} wasmPath
 * @param {string} gzipPath
 * @returns {Promise<void>}
 */
export async function compressWasmFile(wasmPath, gzipPath) {
	const tmpPath = `${gzipPath}.tmp`;
	try {
		await pipeline(
			createReadStream(wasmPath),
			createGzip({ level: zlibConstants.Z_BEST_COMPRESSION }),
			createWriteStream(tmpPath)
		);
		const handle = await open(tmpPath, 'r+');
		try {
			await handle.write(Buffer.from([0, 0, 0, 0]), 0, 4, 4);
			await handle.write(Buffer.from([0x03]), 0, 1, 9);
		} finally {
			await handle.close();
		}
		await rename(tmpPath, gzipPath);
	} catch (error) {
		await unlink(tmpPath).catch(() => undefined);
		throw error;
	}
}

/**
 * Decompress a `.gz` file on disk to `outputPath`.
 * @param {string} gzipPath
 * @param {string} outputPath
 * @returns {Promise<void>}
 */
export async function decompressGzipFile(gzipPath, outputPath) {
	try {
		await pipeline(createReadStream(gzipPath), createGunzip(), createWriteStream(outputPath));
	} catch (error) {
		await unlink(outputPath).catch(() => undefined);
		throw error;
	}
}

/**
 * Validate the structure and security constraints of wasm-manifest.json.
 * @param {unknown} raw
 * @param {string} rootDir
 */
export function validateManifest(raw, rootDir) {
	if (typeof raw !== 'object' || raw === null) {
		throw new Error('WASM manifest must be a JSON object.');
	}

	const manifest = /** @type {Record<string, unknown>} */ (raw);
	if (manifest.version !== 1) {
		throw new Error(`Unsupported WASM manifest version: ${String(manifest.version)}`);
	}

	if (typeof manifest.artifacts !== 'object' || manifest.artifacts === null) {
		throw new Error('WASM manifest must define an "artifacts" object.');
	}

	const resolvedRoot = path.resolve(rootDir);
	const artifacts = /** @type {Record<string, unknown>} */ (manifest.artifacts);

	for (const [slug, value] of Object.entries(artifacts)) {
		if (!/^[a-z0-9_-]+$/.test(slug)) {
			throw new Error(`Invalid artifact key "${slug}".`);
		}
		if (typeof value !== 'object' || value === null) {
			throw new Error(`Artifact "${slug}" must be an object.`);
		}

		const entry = /** @type {Record<string, unknown>} */ (value);
		if (typeof entry.repo !== 'string' || !/^wowjack\/[A-Za-z0-9_.-]+$/.test(entry.repo)) {
			throw new Error(`Artifact "${slug}" has invalid repo "${String(entry.repo)}".`);
		}

		if (typeof entry.targetDir !== 'string' || entry.targetDir.length === 0) {
			throw new Error(`Artifact "${slug}" must specify targetDir.`);
		}

		const resolvedTarget = path.resolve(resolvedRoot, entry.targetDir);
		const relativeTarget = path.relative(resolvedRoot, resolvedTarget);
		if (relativeTarget.startsWith('..') || path.isAbsolute(relativeTarget)) {
			throw new Error(`Artifact "${slug}" targetDir escapes repository root.`);
		}

		if (
			typeof entry.entryJs !== 'string' ||
			path.basename(entry.entryJs) !== entry.entryJs ||
			!entry.entryJs.endsWith('.js')
		) {
			throw new Error(`Artifact "${slug}" has invalid entryJs "${String(entry.entryJs)}".`);
		}

		if (
			typeof entry.wasmFile !== 'string' ||
			path.basename(entry.wasmFile) !== entry.wasmFile ||
			!entry.wasmFile.endsWith('.wasm')
		) {
			throw new Error(`Artifact "${slug}" has invalid wasmFile "${String(entry.wasmFile)}".`);
		}

		if (typeof entry.wasmSha256 !== 'string' || !SHA256_HEX_RE.test(entry.wasmSha256)) {
			throw new Error(`Artifact "${slug}" must specify a valid 64-char hex wasmSha256.`);
		}

		if (entry.releaseUrl !== null) {
			if (typeof entry.releaseUrl !== 'string') {
				throw new Error(`Artifact "${slug}" releaseUrl must be a string or null.`);
			}
			let parsed;
			try {
				parsed = new URL(entry.releaseUrl);
			} catch {
				throw new Error(`Artifact "${slug}" releaseUrl is not a valid URL.`);
			}
			if (parsed.protocol !== 'https:' || !ALLOWED_RELEASE_HOSTS.has(parsed.hostname)) {
				throw new Error(
					`Artifact "${slug}" releaseUrl must use HTTPS on github.com or objects.githubusercontent.com.`
				);
			}
			if (typeof entry.archiveSha256 !== 'string' || !SHA256_HEX_RE.test(entry.archiveSha256)) {
				throw new Error(
					`Artifact "${slug}" must specify archiveSha256 when releaseUrl is configured.`
				);
			}
		}
	}

	/** @type {{
		version: 1;
		artifacts: Record<string, {
			repo: string;
			releaseTag: string | null;
			releaseUrl: string | null;
			archiveSha256: string | null;
			targetDir: string;
			entryJs: string;
			wasmFile: string;
			wasmSha256: string;
		}>;
	}} */
	const validated = /** @type {any} */ (raw);
	return validated;
}
