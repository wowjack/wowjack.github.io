<script lang="ts">
	import { resolve } from '$app/paths';
	import { profile } from '$lib/data/profile';
	import { showcases } from '$lib/data/showcases';
</script>

<svelte:head>
	<title>Showcase | {profile.name}</title>
	<meta
		name="description"
		content="Interactive Rust and Bevy simulations compiled to WebAssembly."
	/>
</svelte:head>

<div class="container">
	<header class="page-header">
		<h1>Showcase</h1>
		<p class="page-subtitle">
			Interactive projects built in Rust with the Bevy engine and compiled to WebAssembly.
		</p>
	</header>

	<div class="card-grid">
		{#each showcases as item (item.slug)}
			<a class="item-card" href={resolve('/showcase/[slug]', { slug: item.slug })}>
				<div>
					<h2>{item.title}</h2>
					<p>{item.summary}</p>
				</div>
				<ul class="tag-list" aria-label="Technologies">
					{#each item.tags as tag (tag)}
						<li class="tag">{tag}</li>
					{/each}
				</ul>
			</a>
		{/each}
	</div>
</div>
