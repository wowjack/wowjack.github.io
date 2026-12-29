<script lang="ts">
	import { profile } from '$lib/data/profile';
</script>

<svelte:head>
	<title>Bio | {profile.name}</title>
	<meta
		name="description"
		content="Biography and research interests of {profile.name} at {profile.institution}."
	/>
</svelte:head>

<div class="container">
	<header class="page-header">
		<h1>{profile.name}</h1>
		<p class="page-subtitle">
			{profile.headline} &middot; {profile.department} &middot; {profile.institution}
		</p>
	</header>

	<div class="surface-card prose">
		<section id="about">
			<h2>About Me</h2>
			<p>
				Currently I'm a computer science PhD student at {profile.institution}, advised by
				<a href={profile.advisor.url} rel="external noopener noreferrer" target="_blank">
					{profile.advisor.name}
				</a>.
			</p>
			<p>{profile.about[1]}</p>
		</section>

		<section id="research-interests">
			<h2>Research Interests</h2>
			<ul>
				{#each profile.researchInterests as topic (topic)}
					<li>{topic}</li>
				{/each}
			</ul>
		</section>

		{#if profile.publications.length > 0}
			<section id="publications">
				<h2>Publications</h2>
				<ul>
					{#each profile.publications as pub (`${pub.title}-${pub.year}`)}
						<li>
							{#if pub.url}
								<a href={pub.url} rel="external noopener noreferrer" target="_blank">
									<strong>{pub.title}</strong>
								</a>
							{:else}
								<strong>{pub.title}</strong>
							{/if}
							, {pub.venue}, {pub.year}.
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if profile.teaching.length > 0}
			<section id="teaching">
				<h2>Teaching</h2>
				<ul>
					{#each profile.teaching as item (`${item.course}-${item.term}`)}
						<li>
							<strong>{item.course}</strong>
							{#if item.role}
								({item.role})
							{/if}
							&ndash; {item.term}
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section id="links">
			<h2>Links</h2>
			<ul>
				<li>
					GitHub:
					<a href={profile.githubUrl} rel="external noopener noreferrer" target="_blank">
						github.com/wowjack
					</a>
				</li>
				<li>
					Advisor:
					<a href={profile.advisor.url} rel="external noopener noreferrer" target="_blank">
						{profile.advisor.name}
					</a>
				</li>
			</ul>
		</section>
	</div>
</div>
