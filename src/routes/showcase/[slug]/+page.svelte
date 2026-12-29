<script lang="ts">
	import { resolve } from '$app/paths';
	import WasmShowcase from '$lib/components/WasmShowcase.svelte';
	import { profile } from '$lib/data/profile';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.showcase.title} | Showcase | {profile.name}</title>
	<meta name="description" content={data.showcase.summary} />
</svelte:head>

<div class="container-wide showcase-detail">
	<nav class="breadcrumb" aria-label="Breadcrumb">
		<a href={resolve('/showcase')}>&larr; Back to Showcase</a>
	</nav>

	<header class="showcase-header">
		<div>
			<h1>{data.showcase.title}</h1>
			<p class="page-subtitle">{data.showcase.description}</p>
		</div>
		<a
			class="source-link"
			href={data.showcase.repoUrl}
			rel="external noopener noreferrer"
			target="_blank"
		>
			View Source on GitHub &nearr;
		</a>
	</header>

	<WasmShowcase showcase={data.showcase} />
</div>

<style>
	.showcase-detail {
		display: flex;
		flex-direction: column;
		gap: 1.15rem;
	}

	.breadcrumb {
		font-size: 0.92rem;
	}

	.showcase-header {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.75rem 1.5rem;
	}

	.showcase-header h1 {
		margin: 0 0 0.35rem;
		font-size: clamp(1.6rem, 3vw, 2.2rem);
	}

	.source-link {
		display: inline-block;
		padding: 0.45rem 0.85rem;
		border-radius: 8px;
		background: var(--bg-surface);
		border: 1px solid var(--border);
		font-size: 0.9rem;
		font-weight: 500;
		white-space: nowrap;
	}

	.source-link:hover {
		border-color: var(--accent);
		text-decoration: none;
	}
</style>
