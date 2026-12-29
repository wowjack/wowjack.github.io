<script lang="ts">
	import { resolve } from '$app/paths';
	import { profile } from '$lib/data/profile';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedTopic = $state<string>('All');

	let filteredNotes = $derived(
		selectedTopic === 'All'
			? data.notes
			: data.notes.filter((note) => note.topics.includes(selectedTopic))
	);
</script>

<svelte:head>
	<title>Notes | {profile.name}</title>
	<meta
		name="description"
		content="Technical notes and setup guides on Rust, WebAssembly, Linux virtualization, and security research."
	/>
</svelte:head>

<div class="container notes-page">
	<header class="page-header">
		<h1>Notes</h1>
		<p class="page-subtitle">
			Technical notes and reference guides on Rust, WebAssembly, systems configuration, and
			research.
		</p>
	</header>

	{#if data.topics.length > 0}
		<div class="topic-filters" role="group" aria-label="Filter notes by topic">
			<button
				type="button"
				class={['filter-pill', { selected: selectedTopic === 'All' }]}
				aria-pressed={selectedTopic === 'All'}
				onclick={() => (selectedTopic = 'All')}
			>
				All ({data.notes.length})
			</button>
			{#each data.topics as topic (topic)}
				<button
					type="button"
					class={['filter-pill', { selected: selectedTopic === topic }]}
					aria-pressed={selectedTopic === topic}
					onclick={() => (selectedTopic = topic)}
				>
					{topic}
				</button>
			{/each}
		</div>
	{/if}

	<div class="notes-list">
		{#each filteredNotes as note (note.slug)}
			<a class="item-card" href={resolve('/notes/[slug]', { slug: note.slug })}>
				<div>
					<h2>{note.title}</h2>
					<p>{note.summary}</p>
				</div>
				{#if note.topics.length > 0}
					<ul class="tag-list" aria-label="Topics">
						{#each note.topics as topic (topic)}
							<li class="tag">{topic}</li>
						{/each}
					</ul>
				{/if}
			</a>
		{/each}
	</div>
</div>

<style>
	.notes-page {
		display: flex;
		flex-direction: column;
		gap: 1.35rem;
	}

	.notes-page .page-header {
		margin-bottom: 0;
	}

	.topic-filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.filter-pill {
		background: var(--bg-surface);
		color: var(--text-muted);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0.3rem 0.8rem;
		font-size: 0.85rem;
		font-family: inherit;
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.filter-pill:hover,
	.filter-pill:focus-visible {
		border-color: var(--accent);
		color: var(--accent);
	}

	.filter-pill.selected {
		background: var(--accent-subtle);
		border-color: var(--accent);
		color: var(--accent);
		font-weight: 600;
	}

	.notes-list {
		display: flex;
		flex-direction: column;
		gap: 0.95rem;
	}
</style>
