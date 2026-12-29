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

# Preview the production static build locally
preview *args:
    pnpm run preview "$@"

# Format all source files with Prettier
fmt:
    pnpm run fmt

# Check formatting and run ESLint
lint:
    pnpm run lint

# Run unit and end-to-end tests
test:
    pnpm run test

# Run Vitest unit tests only
test-unit:
    pnpm run test:unit

# Run Playwright end-to-end tests only
test-e2e:
    pnpm run test:e2e

# Fetch and SHA-256-verify pinned WASM showcase artifacts
fetch-wasm:
    node ./scripts/fetch-wasm.mjs

# Optimize local WASM showcase binaries in-place with wasm-opt
optimize-wasm:
    node ./scripts/optimize-wasm.mjs

# Run all verification steps (format check, lint, typecheck, unit tests, build, E2E tests)
check:
    pnpm run lint
    pnpm run check
    pnpm run test:unit
    pnpm run build
    pnpm run test:e2e

# Remove build outputs and temporary test artifacts
clean:
    rm -rf .svelte-kit build _site test-results playwright-report coverage
