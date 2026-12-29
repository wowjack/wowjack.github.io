<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';
	import Footer from '$lib/components/Footer.svelte';
	import Navbar from '$lib/components/Navbar.svelte';
	import { themeState } from '$lib/theme.svelte';

	let { children }: { children: Snippet } = $props();

	$effect(() => {
		themeState.init();
	});
</script>

<a class="skip-link" href="#main-content">Skip to main content</a>

<div class="app-shell">
	<Navbar />
	<main id="main-content" class="page-main">
		{@render children()}
	</main>
	<Footer />
</div>
