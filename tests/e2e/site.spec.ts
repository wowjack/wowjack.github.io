import { expect, test } from '@playwright/test';

test.describe('wowjack.github.io rebuilt site', () => {
	test('renders home page and navigates cleanly across primary sections', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('h1')).toHaveText('Jack Kingham');
		await expect(page.getByText('Colorado School of Mines').first()).toBeVisible();
		await expect(page.getByRole('link', { name: 'Dr. Kelsey Fulton' })).toBeVisible();

		await page
			.getByRole('navigation', { name: 'Primary' })
			.getByRole('link', { name: 'Bio' })
			.click();
		await expect(page).toHaveURL(/\/bio$/);
		await expect(page.locator('h1')).toHaveText('Jack Kingham');
		await expect(page.locator('body')).not.toContainText('Your Name');
		await expect(page.locator('body')).not.toContainText('Title of Paper');

		await page
			.getByRole('navigation', { name: 'Primary' })
			.getByRole('link', { name: 'Showcase' })
			.click();
		await expect(page).toHaveURL(/\/showcase$/);
		await expect(page.locator('h1')).toHaveText('Showcase');

		await page
			.getByRole('navigation', { name: 'Primary' })
			.getByRole('link', { name: 'Notes' })
			.click();
		await expect(page).toHaveURL(/\/notes$/);
		await expect(page.locator('h1')).toHaveText('Notes');
	});

	test('toggles dark and light themes and persists choice across reloads', async ({ page }) => {
		await page.goto('/');
		const html = page.locator('html');
		await expect(html).toHaveAttribute('data-theme', 'dark');

		const select = page.getByLabel('Color theme');
		await select.selectOption('light');
		await expect(html).toHaveAttribute('data-theme', 'light');

		await page.reload();
		await expect(html).toHaveAttribute('data-theme', 'light');
		await expect(select).toHaveValue('light');
	});

	test('filters technical notes by topic and renders dual-theme syntax-highlighted code', async ({
		page
	}) => {
		await page.goto('/notes');

		// Drafts should not appear in production index
		await expect(page.getByRole('heading', { name: 'Musings' })).toHaveCount(0);
		await expect(
			page.getByRole('heading', { name: 'Compiling and Running Bevy in the Browser' })
		).toHaveCount(0);

		// All 4 published notes appear initially
		await expect(
			page.getByRole('heading', { name: 'Windows 10 VM GPU Passthrough with QEMU/KVM' })
		).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Compiling Rust to WebAssembly' })
		).toBeVisible();

		// Filter by Rust topic
		await page.getByRole('button', { name: 'Rust' }).click();
		await expect(
			page.getByRole('heading', { name: 'Compiling Rust to WebAssembly' })
		).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'Windows 10 VM GPU Passthrough with QEMU/KVM' })
		).toHaveCount(0);

		// Navigate into note and verify build-time Shiki syntax highlighting
		await page.getByRole('link', { name: /Compiling Rust to WebAssembly/ }).click();
		await expect(page).toHaveURL(/\/notes\/rust-to-wasm$/);
		await expect(page.locator('pre.shiki').first()).toBeVisible();
		await expect(page.locator('pre.shiki').first()).toContainText('wasm32-unknown-unknown');
	});

	test('serves showcase pages, isolated runner frames, and static WASM assets', async ({
		page,
		request
	}) => {
		// Regression check: Mandelbrot page has its own proper heading, not "Boids sim"
		await page.goto('/showcase/mandelbrot');
		await expect(page.locator('h1')).toHaveText('Mandelbrot Set Explorer');

		const iframe = page.locator('iframe[title="Mandelbrot Set Explorer WebAssembly canvas"]');
		await expect(iframe).toBeVisible();
		await expect(iframe).toHaveAttribute('src', '/wasm/mandelbrot/index.html?v=0');

		// Reload button increments the runner query parameter cleanly
		await page.getByRole('button', { name: 'Reload' }).click();
		await expect(iframe).toHaveAttribute('src', '/wasm/mandelbrot/index.html?v=1');

		// Verify static assets and .nojekyll resolve cleanly
		const runnerRes = await request.get('/wasm/bevy_boids/index.html');
		expect(runnerRes.status()).toBe(200);

		const assetRes = await request.get('/wasm/bevy_boids/assets/boid.png');
		expect(assetRes.status()).toBe(200);
	});

	test('fits mobile viewports without horizontal overflow', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto('/notes/gpu_passthrough');

		const hasOverflow = await page.evaluate(() => {
			return document.documentElement.scrollWidth > window.innerWidth;
		});
		expect(hasOverflow).toBe(false);
	});
});
