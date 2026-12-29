<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ThemeToggle from './ThemeToggle.svelte';

	type PrimaryRoute = '/' | '/bio' | '/showcase' | '/notes';

	interface NavItem {
		href: PrimaryRoute;
		label: string;
	}

	const navItems: readonly NavItem[] = [
		{ href: '/', label: 'Home' },
		{ href: '/bio', label: 'Bio' },
		{ href: '/showcase', label: 'Showcase' },
		{ href: '/notes', label: 'Notes' }
	];

	function isActive(href: PrimaryRoute, pathname: string): boolean {
		if (href === '/') return pathname === '/';
		return pathname === href || pathname.startsWith(`${href}/`);
	}
</script>

<header class="site-nav-wrapper">
	<nav class="site-nav container-wide" aria-label="Primary">
		<a class="brand" href={resolve('/')}>Jack Kingham</a>

		<div class="nav-right">
			<ul class="nav-links">
				{#each navItems as item (item.href)}
					{@const active = isActive(item.href, page.url.pathname)}
					<li>
						<a
							href={resolve(item.href)}
							aria-current={active ? 'page' : undefined}
							class={{ active }}
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
			<ThemeToggle />
		</div>
	</nav>
</header>

<style>
	.site-nav-wrapper {
		position: sticky;
		top: 0;
		z-index: 1000;
		background: var(--bg-nav);
		backdrop-filter: blur(10px);
		border-bottom: 1px solid var(--border);
	}

	.site-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.25rem;
		padding-block: 0.8rem;
	}

	.brand {
		font-weight: 700;
		font-size: 1.08rem;
		color: var(--text-primary);
		letter-spacing: -0.01em;
	}

	.brand:hover {
		color: var(--accent);
		text-decoration: none;
	}

	.nav-right {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.nav-links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 0.9rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.nav-links a {
		display: inline-block;
		padding: 0.25rem 0.5rem;
		border-radius: 6px;
		font-size: 0.96rem;
		font-weight: 500;
		color: var(--text-muted);
	}

	.nav-links a:hover,
	.nav-links a:focus-visible {
		color: var(--accent);
		background: var(--accent-subtle);
		text-decoration: none;
	}

	.nav-links a.active {
		color: var(--accent);
		background: var(--accent-subtle);
	}
</style>
