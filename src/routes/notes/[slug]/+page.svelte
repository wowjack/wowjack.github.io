<script lang="ts">
	import { resolve } from '$app/paths';
	import { profile } from '$lib/data/profile';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.note.title} | Notes | {profile.name}</title>
	<meta name="description" content={data.note.summary} />
</svelte:head>

<article class="container note-article">
	<nav class="breadcrumb" aria-label="Breadcrumb">
		<a href={resolve('/notes')}>&larr; Back to Notes</a>
	</nav>

	<header class="page-header">
		<h1>{data.note.title}</h1>
		<p class="page-subtitle">{data.note.summary}</p>
		{#if data.note.topics.length > 0}
			<ul class="tag-list note-tags" aria-label="Topics">
				{#each data.note.topics as topic (topic)}
					<li class="tag">{topic}</li>
				{/each}
			</ul>
		{/if}
	</header>

	<div class="surface-card prose">
		<!-- Trusted build-time HTML rendered from repository markdown in src/content/notes -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html data.note.html}
	</div>
</article>

<style>
	.note-article {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
	}

	.note-article .page-header {
		margin-bottom: 0.25rem;
	}

	.breadcrumb {
		font-size: 0.92rem;
	}

	.note-tags {
		margin-top: 0.85rem;
	}
</style>
