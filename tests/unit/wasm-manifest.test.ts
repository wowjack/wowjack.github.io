import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
	compressedWasmFilename,
	compressWasmFile,
	decompressGzipFile,
	sha256File,
	sha256GzipPayload,
	validateManifest
} from '../../scripts/wasm-manifest-lib.mjs';
import { fetchCompressedWasm } from '../../static/wasm/wasm-loader.js';

const ROOT_DIR = process.cwd();
const VALID_SHA = 'a'.repeat(64);

// Minimal valid WebAssembly module exporting `answer() -> i32 (42)`.
const SAMPLE_WASM = new Uint8Array([
	0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7f, 0x03,
	0x02, 0x01, 0x00, 0x07, 0x0a, 0x01, 0x06, 0x61, 0x6e, 0x73, 0x77, 0x65, 0x72, 0x00, 0x00, 0x0a,
	0x06, 0x01, 0x04, 0x00, 0x41, 0x2a, 0x0b
]);

async function exists(filePath: string): Promise<boolean> {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
}

describe('WASM manifest validation and integrity', () => {
	it('validates wasm-manifest.json and verifies staged .wasm.gz payloads without leftover raw .wasm files', async () => {
		const raw = JSON.parse(await readFile(path.join(ROOT_DIR, 'wasm-manifest.json'), 'utf8'));
		const manifest = validateManifest(raw, ROOT_DIR);

		expect(Object.keys(manifest.artifacts)).toEqual([
			'boids-bevy',
			'pathfinding-bevy',
			'mandelbrot-bevy'
		]);

		for (const entry of Object.values(manifest.artifacts)) {
			const rawWasmPath = path.join(ROOT_DIR, entry.targetDir, entry.wasmFile);
			const gzipWasmPath = path.join(
				ROOT_DIR,
				entry.targetDir,
				compressedWasmFilename(entry.wasmFile)
			);

			expect(await exists(rawWasmPath)).toBe(false);
			expect(await exists(gzipWasmPath)).toBe(true);

			const digest = await sha256GzipPayload(gzipWasmPath);
			expect(digest).toBe(entry.wasmSha256);
		}
	});

	it('deterministically compresses and decompresses WASM files and rejects corrupt gzip files', async () => {
		const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'wasm-gzip-test-'));
		try {
			const rawPath = path.join(tmpDir, 'sample.wasm');
			const gzPath = path.join(tmpDir, 'sample.wasm.gz');
			const restoredPath = path.join(tmpDir, 'restored.wasm');
			const corruptGzPath = path.join(tmpDir, 'corrupt.wasm.gz');

			await writeFile(rawPath, SAMPLE_WASM);
			const expectedSha = await sha256File(rawPath);

			await compressWasmFile(rawPath, gzPath);
			const gzBytes = await readFile(gzPath);
			expect(gzBytes[0]).toBe(0x1f);
			expect(gzBytes[1]).toBe(0x8b);
			// Normalized RFC 1952 mtime (0) and UNIX OS byte (0x03)
			expect([...gzBytes.subarray(4, 8)]).toEqual([0, 0, 0, 0]);
			expect(gzBytes[9]).toBe(0x03);

			expect(await sha256GzipPayload(gzPath)).toBe(expectedSha);

			await decompressGzipFile(gzPath, restoredPath);
			expect(new Uint8Array(await readFile(restoredPath))).toEqual(SAMPLE_WASM);

			await writeFile(corruptGzPath, Buffer.from('not valid gzip bytes'));
			await expect(sha256GzipPayload(corruptGzPath)).rejects.toThrow();
		} finally {
			await rm(tmpDir, { recursive: true, force: true });
		}
	});

	it('rejects path traversal, untrusted release hosts, and missing checksums', () => {
		const makeManifest = (overrides: Record<string, unknown>) => ({
			version: 1,
			artifacts: {
				'boids-bevy': {
					repo: 'wowjack/boids-bevy',
					releaseTag: null,
					releaseUrl: null,
					archiveSha256: null,
					targetDir: 'static/wasm/boids-bevy',
					entryJs: 'boids_bevy.js',
					wasmFile: 'boids_bevy_bg.wasm',
					wasmSha256: VALID_SHA,
					...overrides
				}
			}
		});

		expect(() => validateManifest(makeManifest({ targetDir: '../escape' }), ROOT_DIR)).toThrow(
			/escapes repository root/
		);
		expect(() => validateManifest(makeManifest({ repo: 'attacker/boids-bevy' }), ROOT_DIR)).toThrow(
			/invalid repo/
		);
		expect(() =>
			validateManifest(
				makeManifest({
					releaseUrl: 'https://evil.example.com/boid.tar.gz',
					archiveSha256: VALID_SHA
				}),
				ROOT_DIR
			)
		).toThrow(/must use HTTPS on github\.com/);
		expect(() =>
			validateManifest(
				makeManifest({
					releaseUrl: 'http://github.com/wowjack/boids-bevy/releases/download/v1.0/wasm.tar.gz',
					archiveSha256: VALID_SHA
				}),
				ROOT_DIR
			)
		).toThrow(/must use HTTPS/);
		expect(() =>
			validateManifest(
				makeManifest({
					releaseUrl: 'https://github.com/wowjack/boids-bevy/releases/download/v1.0/wasm.tar.gz',
					archiveSha256: null
				}),
				ROOT_DIR
			)
		).toThrow(/must specify archiveSha256/);
	});
});

describe('fetchCompressedWasm client streaming loader', () => {
	it('streams and decompresses .wasm.gz payloads directly into WebAssembly.instantiateStreaming', async () => {
		const compressed = new Uint8Array(gzipSync(SAMPLE_WASM, { level: 9 }));
		const fakeFetch: typeof fetch = async () =>
			new Response(compressed, {
				status: 200,
				headers: { 'Content-Type': 'application/gzip' }
			});

		const wasmResponse = await fetchCompressedWasm('https://example.test/app.wasm.gz', fakeFetch);
		expect(wasmResponse.headers.get('Content-Type')).toBe('application/wasm');

		const { instance } = await WebAssembly.instantiateStreaming(wasmResponse);
		const answer = instance.exports.answer as () => number;
		expect(answer()).toBe(42);
	});

	it('handles 1-byte chunked network streams across the 4-byte magic header boundary', async () => {
		const compressed = new Uint8Array(gzipSync(SAMPLE_WASM, { level: 9 }));
		let index = 0;
		const singleByteStream = new ReadableStream<Uint8Array<ArrayBuffer>>({
			pull(controller) {
				if (index >= compressed.byteLength) {
					controller.close();
					return;
				}
				controller.enqueue(compressed.slice(index, index + 1));
				index += 1;
			}
		});

		const fakeFetch: typeof fetch = async () => new Response(singleByteStream, { status: 200 });
		const wasmResponse = await fetchCompressedWasm('https://example.test/app.wasm.gz', fakeFetch);
		const { instance } = await WebAssembly.instantiateStreaming(wasmResponse);
		const answer = instance.exports.answer as () => number;
		expect(answer()).toBe(42);
	});

	it('passes through already-decompressed WASM streams when a server applies Content-Encoding', async () => {
		const fakeFetch: typeof fetch = async () =>
			new Response(SAMPLE_WASM, {
				status: 200,
				headers: { 'Content-Type': 'application/octet-stream' }
			});

		const wasmResponse = await fetchCompressedWasm('https://example.test/app.wasm.gz', fakeFetch);
		expect(wasmResponse.headers.get('Content-Type')).toBe('application/wasm');

		const { instance } = await WebAssembly.instantiateStreaming(wasmResponse);
		const answer = instance.exports.answer as () => number;
		expect(answer()).toBe(42);
	});

	it('rejects HTTP errors, empty bodies, truncated headers, and HTML fallback responses', async () => {
		await expect(
			fetchCompressedWasm(
				'https://example.test/missing.wasm.gz',
				async () => new Response('Not Found', { status: 404, statusText: 'Not Found' })
			)
		).rejects.toThrow(/Failed to fetch WASM \(404/);

		await expect(
			fetchCompressedWasm(
				'https://example.test/empty.wasm.gz',
				async () => new Response(null, { status: 200 })
			)
		).rejects.toThrow(/readable body stream/);

		await expect(
			fetchCompressedWasm(
				'https://example.test/short.wasm.gz',
				async () => new Response(new Uint8Array([0x1f, 0x8b]), { status: 200 })
			)
		).rejects.toThrow(/truncated/);

		await expect(
			fetchCompressedWasm(
				'https://example.test/fallback.wasm.gz',
				async () => new Response('<!doctype html><html>404</html>', { status: 200 })
			)
		).rejects.toThrow(/Unexpected WASM payload header/);
	});
});
