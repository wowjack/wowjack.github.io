<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} | Jack Kingham</title>
</svelte:head>

<div class="container">
	<section class="surface-card">
		<h1>{page.status}</h1>
		<p>{page.error?.message ?? 'The requested page could not be found.'}</p>
		<p><a href={resolve('/')}>Return to Home</a></p>
	</section>
</div>
