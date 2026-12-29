<footer class="site-footer">
	<div class="container-wide footer-inner">
		<p>&copy; {new Date().getFullYear()} Jack Kingham</p>
		<p class="footer-links">
			<a href="https://github.com/wowjack" rel="noopener noreferrer" target="_blank">GitHub</a>
		</p>
	</div>
</footer>

<style>
	.site-footer {
		border-top: 1px solid var(--border);
		background: var(--bg-surface);
		color: var(--text-muted);
		font-size: 0.9rem;
	}

	.footer-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
		padding-block: 1.1rem;
	}

	p {
		margin: 0;
	}

	.footer-links {
		display: flex;
		gap: 1rem;
	}
</style>
