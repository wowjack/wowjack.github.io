import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { sha256File, validateManifest } from '../../scripts/wasm-manifest-lib.mjs';

const ROOT_DIR = process.cwd();
const VALID_SHA = 'a'.repeat(64);

describe('WASM manifest validation and integrity', () => {
	it('validates the repository wasm-manifest.json and verifies staged WASM files exist', async () => {
		const raw = JSON.parse(await readFile(path.join(ROOT_DIR, 'wasm-manifest.json'), 'utf8'));
		const manifest = validateManifest(raw, ROOT_DIR);

		expect(Object.keys(manifest.artifacts)).toEqual([
			'boids-bevy',
			'pathfinding-bevy',
			'mandelbrot-bevy'
		]);

		for (const entry of Object.values(manifest.artifacts)) {
			const wasmPath = path.join(ROOT_DIR, entry.targetDir, entry.wasmFile);
			const digest = await sha256File(wasmPath);
			expect(digest).toBe(entry.wasmSha256);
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
