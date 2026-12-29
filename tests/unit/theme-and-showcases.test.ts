import { describe, expect, it } from 'vitest';
import { profile } from '../../src/lib/data/profile';
import { getShowcaseBySlug, showcases } from '../../src/lib/data/showcases';
import { DEFAULT_THEME, parseTheme } from '../../src/lib/theme.svelte';

describe('theme input validation', () => {
	it('accepts valid themes and falls back safely on untrusted values', () => {
		expect(parseTheme('dark')).toBe('dark');
		expect(parseTheme('light')).toBe('light');
		expect(parseTheme('solarized')).toBe(DEFAULT_THEME);
		expect(parseTheme(null)).toBe(DEFAULT_THEME);
		expect(parseTheme(undefined)).toBe(DEFAULT_THEME);
		expect(parseTheme('<script>alert(1)</script>')).toBe(DEFAULT_THEME);
	});
});

describe('showcase registry and profile data', () => {
	it('exposes all three Bevy showcase projects with distinct titles and valid runner paths', () => {
		expect(showcases.map((s) => s.slug)).toEqual([
			'boids-bevy',
			'pathfinding-bevy',
			'mandelbrot-bevy'
		]);

		const boids = getShowcaseBySlug('boids-bevy');
		expect(boids?.repoUrl).toBe('https://github.com/wowjack/boids-bevy');
		expect(boids?.runnerPath).toBe('/wasm/boids-bevy/index.html');

		const pathfinding = getShowcaseBySlug('pathfinding-bevy');
		expect(pathfinding?.repoUrl).toBe('https://github.com/wowjack/pathfinding-bevy');
		expect(pathfinding?.runnerPath).toBe('/wasm/pathfinding-bevy/index.html');

		// Regression test: old site had copy-pasted "Boids sim" as the Mandelbrot page heading.
		const mandelbrot = getShowcaseBySlug('mandelbrot-bevy');
		expect(mandelbrot?.title).toBe('Mandelbrot Set Explorer');
		expect(mandelbrot?.repoUrl).toBe('https://github.com/wowjack/mandelbrot-bevy');
		expect(mandelbrot?.runnerPath).toBe('/wasm/mandelbrot-bevy/index.html');

		expect(getShowcaseBySlug('nonexistent')).toBeUndefined();
	});

	it('contains real profile details without legacy placeholder strings', () => {
		expect(profile.name).toBe('Jack Kingham');
		expect(profile.institution).toBe('Colorado School of Mines');
		expect(JSON.stringify(profile)).not.toContain('Your Name');
		expect(JSON.stringify(profile)).not.toContain('Title of Paper');
		expect(JSON.stringify(profile)).not.toContain('your.email@university.edu');
	});
});
