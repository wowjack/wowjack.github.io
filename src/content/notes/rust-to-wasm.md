---
title: 'Compiling Rust to WebAssembly'
summary: 'Step-by-step workflow for compiling Rust crates to wasm32-unknown-unknown, generating JS bindings with wasm-bindgen, and pinning toolchains.'
topics: [Rust, WebAssembly]
draft: false
order: 2
---

## 1. Setup

Make sure the `wasm32-unknown-unknown` build target is installed. This can be configured declaratively using a `rust-toolchain.toml` file (detailed below) or installed manually via `rustup`:

```bash
rustup target install wasm32-unknown-unknown
```

You also need a tool to generate JavaScript bindings for interacting with the compiled `.wasm` binary. The most direct tool for this is `wasm-bindgen-cli`:

```bash
cargo install wasm-bindgen-cli
```

## 2. Build

Compile the crate in release mode targeting WebAssembly:

```bash
cargo build --release --target wasm32-unknown-unknown
```

## 3. Generate JS Bindings

Generate the browser ES module glue and WebAssembly wrapper using `wasm-bindgen`:

```bash
wasm-bindgen [[wasm-file]] --out-dir [[bindings-dir]] --target web
```

## 4. Run in the Browser

`wasm-bindgen` writes several files to the output directory, of which `[[project_name]]_bg.wasm` and `[[project_name]].js` are the primary artifacts needed at runtime.

Load and initialize the module from a `<script type="module">` block:

```javascript
import init from './[[project_name]].js';

init().finally(() => {
	console.log('WASM module loaded and running.');
});
```

The workflow above applies directly to binary (`main.rs`) crates. Library crates can selectively expose Rust functions and types to JavaScript using `#[wasm_bindgen]` attributes from the `wasm-bindgen` crate.

## 5. Toolchain Pinning (`rust-toolchain.toml`)

Pinning the Rust channel and required compilation targets in a `rust-toolchain.toml` file at the workspace root (alongside `Cargo.toml`) avoids `wasm-bindgen` and crate compatibility drift over time:

```toml
[toolchain]
channel = "stable"
targets = ["wasm32-unknown-unknown"]
```
