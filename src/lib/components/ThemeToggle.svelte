<script lang="ts">
	import { themeState, type Theme } from '$lib/theme.svelte';

	function handleChange(event: Event): void {
		const target = event.currentTarget as HTMLSelectElement;
		themeState.set(target.value as Theme);
	}
</script>

<div class="theme-control">
	<label class="sr-only" for="theme-select">Color theme</label>
	<select
		id="theme-select"
		aria-label="Color theme"
		value={themeState.current}
		onchange={handleChange}
	>
		<option value="dark">Dark</option>
		<option value="light">Light</option>
	</select>
</div>

<style>
	.theme-control {
		display: flex;
		align-items: center;
	}

	select {
		appearance: auto;
		background: var(--bg-elevated);
		color: var(--text-primary);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 0.35rem 0.65rem;
		font-size: 0.88rem;
		font-family: inherit;
		cursor: pointer;
	}

	select:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}
</style>
