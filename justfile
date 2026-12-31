set positional-arguments

# List available recipes
default:
    @just --list

# Start the SvelteKit development server
dev *args:
    pnpm run dev "$@"

# Build the static production site into ./build
build:
    pnpm run build

# Serve the production build from ./build (run `just build` first)
run *args:
    pnpm run preview "$@"

# Format all source files with Prettier
fmt:
    pnpm run fmt

[private]
fmt-check:
    pnpm run fmt:check

# Run ESLint and svelte-check
lint:
    pnpm run lint
    pnpm run check

# Run unit and end-to-end tests
test:
    pnpm run test

# Run Vitest unit tests only
test-unit:
    pnpm run test:unit

# Run Playwright end-to-end tests only
test-e2e:
    pnpm run test:e2e

# Fetch, gzip-compress (.wasm.gz), and SHA-256-verify pinned WASM showcase artifacts
fetch-wasm:
    node ./scripts/fetch-wasm.mjs

# Optimize WASM showcase binaries with wasm-opt and re-compress to .wasm.gz
optimize-wasm:
    node ./scripts/optimize-wasm.mjs

# Run all verification steps (format check, lint, typecheck, build, unit and E2E tests)
check: fmt-check lint build test

# Remove build outputs and temporary test artifacts
clean:
    rm -rf .svelte-kit build _site test-results playwright-report coverage
