interface FolioWasmExports {
  memory: WebAssembly.Memory;
  get_buffer_ptr: () => number;
  get_buffer_len: () => number;
  compute_wave_field: (cols: number, rows: number, time: number, amp: number, freq: number) => number;
  step_orbital_nodes: (count: number, time: number, radius: number, burst: number) => number;
}

let wasmExports: FolioWasmExports | null = null;
let loadAttempted = false;

/**
 * Lazily loads the 1.6 KB Rust WebAssembly compute kernel (/folio_wasm.wasm).
 * Falls back transparently to pure TypeScript math before load completes.
 */
export function initFolioWasm(): void {
  if (loadAttempted || typeof window === 'undefined' || typeof WebAssembly === 'undefined') return;
  loadAttempted = true;

  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const url = `${base.endsWith('/') ? base : `${base}/`}folio_wasm.wasm`;

  const instantiate = async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      let instance: WebAssembly.Instance;
      if (typeof WebAssembly.instantiateStreaming === 'function') {
        try {
          const streamed = await WebAssembly.instantiateStreaming(res.clone(), {});
          instance = streamed.instance;
        } catch {
          const bytes = await res.arrayBuffer();
          const compiled = await WebAssembly.instantiate(bytes, {});
          instance = compiled.instance;
        }
      } else {
        const bytes = await res.arrayBuffer();
        const compiled = await WebAssembly.instantiate(bytes, {});
        instance = compiled.instance;
      }
      wasmExports = instance.exports as unknown as FolioWasmExports;
    } catch {
      // JS fallback remains active
    }
  };

  void instantiate();
}

export function isRustWasmReady(): boolean {
  return wasmExports !== null;
}

/**
 * Computes a grid wave heightfield using the Rust WASM kernel when loaded,
 * returning a Float32Array view over linear WASM memory (zero copy).
 */
export function computeWaveFieldWasm(
  cols: number,
  rows: number,
  time: number,
  amp: number,
  freq: number,
  fallbackOut: Float32Array
): Float32Array {
  if (wasmExports) {
    const written = wasmExports.compute_wave_field(cols, rows, time, amp, freq);
    const ptr = wasmExports.get_buffer_ptr();
    return new Float32Array(wasmExports.memory.buffer, ptr, written);
  }
  const halfC = cols * 0.5;
  const halfR = rows * 0.5;
  const count = Math.min(cols * rows, fallbackOut.length);
  for (let i = 0; i < count; i++) {
    const gx = (i % cols) - halfC;
    const gz = Math.floor(i / cols) - halfR;
    const w1 = Math.sin(gx * freq + time * 1.4);
    const w2 = Math.cos(gz * (freq * 0.85) - time * 1.1);
    const ripple = Math.sin((gx * gx + gz * gz) * 0.08 - time * 1.8) * 0.35;
    fallbackOut[i] = (w1 * w2 + ripple) * amp;
  }
  return fallbackOut;
}
