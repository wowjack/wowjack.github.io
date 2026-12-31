# wowjack.github.io

Personal website, technical notes, and interactive Rust/Bevy WebAssembly showcase for Jack Kingham.

Built with **Svelte 5** (runes), **SvelteKit** (`@sveltejs/adapter-static`), **TypeScript**, **pnpm**, and a declarative **Nix** flake environment.

## Environment Setup

Enter the reproducible development shell via Nix (or automatically with `direnv allow`):

```bash
nix develop
pnpm install
```

## Commands (`just`)

All day-to-day workflows are exposed through the root `justfile`:

- `just dev` — Start the local SvelteKit dev server.
- `just build` — Build the prerendered static site into `./build`.
- `just run` — Serve the production build from `./build` locally (run `just build` first).
- `just fmt` — Format all source files with Prettier.
- `just lint` — Run ESLint and `svelte-check`.
- `just test` — Run Vitest unit tests and Playwright end-to-end tests (`just test-unit` and `just test-e2e` run one or the other).
- `just check` — Run the full verification suite (format check, `lint`, production build, and `test`).
- `just fetch-wasm` — Fetch (if `releaseUrl` is configured), gzip-compress (`.wasm.gz`), and SHA-256-verify all Bevy WASM showcase binaries against `wasm-manifest.json`.
- `just optimize-wasm` — Optimize staged WASM showcase binaries with `wasm-opt -Oz`, re-compress to `.wasm.gz`, and update `wasm-manifest.json`.
- `just clean` — Remove build outputs and temporary test artifacts.

## Content & WASM Showcases

- **Notes (`src/content/notes/*.md`):** Add Markdown files with `title`, `summary`, `topics`, `draft`, and `order` frontmatter. Code blocks are syntax-highlighted at build time with Shiki using dual light/dark CSS variables (zero client-side highlighting JS).
- **Showcases (`wasm-manifest.json` & `static/wasm/<slug>/`):** Each Bevy demo runs inside an isolated same-origin runner frame (`/wasm/<slug>/index.html`) so WebGL and `winit` event loops tear down cleanly on route navigation. WASM binaries are stored and served as `.wasm.gz` files and stream-decompressed client-side via `DecompressionStream('gzip')` directly into `WebAssembly.instantiateStreaming`, keeping static hosts like GitHub Pages fast without custom HTTP `Content-Encoding` headers. Once an upstream Bevy repository publishes a `.tar.gz` release bundle containing its `.js` bindings, `wasm-opt`-optimized `.wasm`, and `assets/`, populate `releaseUrl` and `archiveSha256` in `wasm-manifest.json` so `just fetch-wasm` pulls, compresses, and verifies it automatically.
