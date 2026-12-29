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
		expect(showcases.map((s) => s.slug)).toEqual(['bevy_boids', 'pathfinding', 'mandelbrot']);

		// Regression test: old site had copy-pasted "Boids sim" as the Mandelbrot page heading.
		const mandelbrot = getShowcaseBySlug('mandelbrot');
		expect(mandelbrot?.title).toBe('Mandelbrot Set Explorer');
		expect(mandelbrot?.runnerPath).toBe('/wasm/mandelbrot/index.html');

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
