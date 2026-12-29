<script lang="ts">
	import { resolve } from '$app/paths';
	import { profile } from '$lib/data/profile';
	import { showcases } from '$lib/data/showcases';
</script>

<svelte:head>
	<title>{profile.name} | {profile.headline}</title>
	<meta
		name="description"
		content="{profile.name} — {profile.headline} at {profile.institution}."
	/>
</svelte:head>

<div class="container home-stack">
	<header class="hero surface-card">
		<p class="eyebrow">{profile.institution}</p>
		<h1>{profile.name}</h1>
		<p class="headline">{profile.headline}</p>

		<div class="intro">
			<p>
				Currently I'm a computer science PhD student at {profile.institution}, advised by
				<a href={profile.advisor.url} rel="external noopener noreferrer" target="_blank">
					{profile.advisor.name}
				</a>.
			</p>
			<p>{profile.about[1]}</p>
		</div>

		<ul class="tag-list" aria-label="Research areas">
			{#each profile.researchInterests as interest (interest)}
				<li class="tag">{interest}</li>
			{/each}
		</ul>
	</header>

	<section aria-labelledby="explore-heading">
		<h2 id="explore-heading" class="section-heading">Explore</h2>
		<div class="card-grid">
			<a class="item-card" href={resolve('/bio')}>
				<div>
					<h3>Bio &amp; Research</h3>
					<p>Academic background, research focus in developer security, and contact details.</p>
				</div>
				<span class="card-cta">Read bio &rarr;</span>
			</a>

			<a class="item-card" href={resolve('/showcase')}>
				<div>
					<h3>Interactive Showcase</h3>
					<p>
						{showcases.length} browser simulations written in Rust with Bevy and compiled to WebAssembly.
					</p>
				</div>
				<span class="card-cta">Launch demos &rarr;</span>
			</a>

			<a class="item-card" href={resolve('/notes')}>
				<div>
					<h3>Technical Notes</h3>
					<p>
						Practical reference guides on Rust, WebAssembly, Linux virtualization, and research.
					</p>
				</div>
				<span class="card-cta">Browse notes &rarr;</span>
			</a>
		</div>
	</section>
</div>

<style>
	.home-stack {
		display: flex;
		flex-direction: column;
		gap: 2.25rem;
	}

	.eyebrow {
		margin: 0 0 0.35rem;
		font-size: 0.85rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--accent);
	}

	.hero h1 {
		margin: 0 0 0.35rem;
		font-size: clamp(2rem, 4vw, 2.75rem);
		line-height: 1.15;
		letter-spacing: -0.02em;
	}

	.headline {
		margin: 0 0 1.25rem;
		font-size: 1.12rem;
		color: var(--text-muted);
	}

	.intro {
		margin-bottom: 1.35rem;
	}

	.intro p {
		margin: 0 0 0.85rem;
	}

	.intro p:last-child {
		margin-bottom: 0;
	}

	.section-heading {
		margin: 0 0 1rem;
		font-size: 1.3rem;
		color: var(--text-primary);
	}

	.card-cta {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--accent);
	}
</style>
