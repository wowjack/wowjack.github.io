const GZIP_MAGIC_0 = 0x1f;
const GZIP_MAGIC_1 = 0x8b;
const WASM_MAGIC_0 = 0x00;
const WASM_MAGIC_1 = 0x61;
const WASM_MAGIC_2 = 0x73;
const WASM_MAGIC_3 = 0x6d;

/**
 * Fetch a `.wasm.gz` binary and return a streaming `application/wasm` Response
 * compatible with `WebAssembly.instantiateStreaming` and `wasm-bindgen`.
 *
 * Peeks the first 4 bytes so both raw `.wasm.gz` streams (as served by GitHub
 * Pages) and streams transparently decompressed at the HTTP layer
 * (`Content-Encoding: gzip`) pass straight into streaming WebAssembly compilation.
 *
 * @param {string | URL} url
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<Response>}
 */
export async function fetchCompressedWasm(url, fetchImpl = globalThis.fetch) {
	const response = await fetchImpl(url);
	if (!response.ok) {
		throw new Error(`Failed to fetch WASM (${response.status} ${response.statusText})`);
	}
	if (!response.body) {
		throw new Error('WASM response did not include a readable body stream.');
	}

	const reader = response.body.getReader();
	/** @type {Uint8Array<ArrayBuffer>[]} */
	const prefixChunks = [];
	let prefixLength = 0;
	let streamDone = false;

	while (prefixLength < 4) {
		const { done, value } = await reader.read();
		if (done) {
			streamDone = true;
			break;
		}
		if (value && value.byteLength > 0) {
			prefixChunks.push(value);
			prefixLength += value.byteLength;
		}
	}

	if (prefixLength < 4) {
		await reader.cancel().catch(() => undefined);
		throw new Error('Compressed WASM payload is truncated.');
	}

	const header = new Uint8Array(4);
	let copied = 0;
	for (const chunk of prefixChunks) {
		for (let i = 0; i < chunk.byteLength && copied < 4; i += 1) {
			header[copied] = chunk[i];
			copied += 1;
		}
		if (copied === 4) break;
	}

	const isGzip = header[0] === GZIP_MAGIC_0 && header[1] === GZIP_MAGIC_1;
	const isRawWasm =
		header[0] === WASM_MAGIC_0 &&
		header[1] === WASM_MAGIC_1 &&
		header[2] === WASM_MAGIC_2 &&
		header[3] === WASM_MAGIC_3;

	if (!isGzip && !isRawWasm) {
		await reader.cancel().catch(() => undefined);
		throw new Error('Unexpected WASM payload header (expected gzip or WebAssembly magic bytes).');
	}

	if (isGzip && typeof DecompressionStream !== 'function') {
		await reader.cancel().catch(() => undefined);
		throw new Error(
			'This browser does not support DecompressionStream for gzip-compressed WebAssembly.'
		);
	}

	const rawStream = new ReadableStream({
		start(controller) {
			for (const chunk of prefixChunks) {
				controller.enqueue(chunk);
			}
			if (streamDone) {
				controller.close();
			}
		},
		async pull(controller) {
			const { done, value } = await reader.read();
			if (done) {
				controller.close();
				return;
			}
			controller.enqueue(value);
		},
		cancel(reason) {
			return reader.cancel(reason);
		}
	});

	const wasmStream = isGzip ? rawStream.pipeThrough(new DecompressionStream('gzip')) : rawStream;

	return new Response(wasmStream, {
		status: 200,
		headers: { 'Content-Type': 'application/wasm' }
	});
}
