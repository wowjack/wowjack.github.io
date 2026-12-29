<script lang="ts">
	import type { ShowcaseProject } from '$lib/data/showcases';

	type RunnerStatus = 'loading' | 'ready' | 'error';

	interface RunnerMessage {
		type: 'bevy-showcase-status';
		slug: string;
		status: RunnerStatus;
		detail?: string;
	}

	let { showcase }: { showcase: ShowcaseProject } = $props();

	let runKey = $state(0);
	let status = $state<RunnerStatus>('loading');
	let errorDetail = $state<string | null>(null);
	let stageElement = $state<HTMLDivElement | null>(null);

	let iframeSrc = $derived(`${showcase.runnerPath}?v=${runKey}`);

	$effect(() => {
		// Reset status whenever the selected showcase or runKey changes.
		void showcase.slug;
		void runKey;
		status = 'loading';
		errorDetail = null;
	});

	$effect(() => {
		function onMessage(event: MessageEvent<unknown>): void {
			if (event.origin !== window.location.origin) return;
			if (typeof event.data !== 'object' || event.data === null) return;
			const payload = event.data as Partial<RunnerMessage>;
			if (payload.type !== 'bevy-showcase-status' || payload.slug !== showcase.slug) return;
			if (
				payload.status === 'loading' ||
				payload.status === 'ready' ||
				payload.status === 'error'
			) {
				status = payload.status;
				errorDetail = typeof payload.detail === 'string' ? payload.detail : null;
			}
		}

		window.addEventListener('message', onMessage);
		return () => {
			window.removeEventListener('message', onMessage);
		};
	});

	function reloadSimulation(): void {
		runKey += 1;
	}

	async function requestFullscreen(): Promise<void> {
		if (!stageElement || typeof stageElement.requestFullscreen !== 'function') return;
		try {
			await stageElement.requestFullscreen();
		} catch {
			// Fullscreen may be blocked by browser policy.
		}
	}
</script>

<section class="showcase-shell" aria-label="{showcase.title} simulation">
	<div class="showcase-toolbar">
		<div class="status-pill" data-status={status}>
			{#if status === 'loading'}
				Loading WASM…
			{:else if status === 'ready'}
				Running
			{:else}
				Error
			{/if}
		</div>

		<div class="toolbar-actions">
			<button type="button" class="action-btn" onclick={reloadSimulation}>Reload</button>
			<button type="button" class="action-btn" onclick={requestFullscreen}>Fullscreen</button>
		</div>
	</div>

	<div class="showcase-stage" bind:this={stageElement}>
		<iframe
			title="{showcase.title} WebAssembly canvas"
			src={iframeSrc}
			loading="eager"
			allow="fullscreen"
		></iframe>
	</div>

	{#if status === 'error' && errorDetail}
		<p class="error-note" role="alert">
			Simulation error: {errorDetail}
		</p>
	{/if}
</section>

<style>
	.showcase-shell {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.showcase-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.status-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.84rem;
		font-weight: 600;
		padding: 0.25rem 0.7rem;
		border-radius: 999px;
		background: var(--bg-surface);
		border: 1px solid var(--border);
		color: var(--text-muted);
	}

	.status-pill[data-status='ready'] {
		color: var(--accent);
		border-color: var(--accent);
	}

	.status-pill[data-status='error'] {
		color: #ff8a8a;
		border-color: #ff8a8a;
	}

	.toolbar-actions {
		display: flex;
		gap: 0.5rem;
	}

	.action-btn {
		background: var(--bg-surface);
		color: var(--text-primary);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.35rem 0.75rem;
		font-size: 0.86rem;
		font-family: inherit;
		cursor: pointer;
		transition: border-color 0.15s ease;
	}

	.action-btn:hover,
	.action-btn:focus-visible {
		border-color: var(--accent);
		color: var(--accent);
	}

	.showcase-stage {
		width: 100%;
		aspect-ratio: 16 / 10;
		min-height: 24rem;
		max-height: 78vh;
		background: #141417;
		border: 1px solid var(--border);
		border-radius: 12px;
		overflow: hidden;
		box-shadow: var(--shadow-card);
	}

	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.error-note {
		margin: 0;
		font-size: 0.9rem;
		color: #ff8a8a;
	}
</style>
