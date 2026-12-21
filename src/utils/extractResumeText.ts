/**
 * Decompress a FlateDecode PDF stream in the browser using Web Compression Streams.
 */
async function inflateBytes(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') return bytes;
  for (const format of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      writer.write(new Uint8Array(bytes));
      writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      // Try next format
    }
  }
  return bytes;
}

function decodePdfLiteral(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function extractTextOperators(content: string): string {
  const chunks: string[] = [];
  const tjMatches = content.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
  for (const m of tjMatches) {
    chunks.push(decodePdfLiteral(m[1]));
  }
  const tjArrayMatches = content.matchAll(/\[((?:[^[\]]|\([^)]*\))*)\]\s*TJ/g);
  for (const m of tjArrayMatches) {
    const inner = m[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
    const line = Array.from(inner, (part) => decodePdfLiteral(part[1])).join('');
    if (line) chunks.push(line);
  }
  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Extract plain text from an uploaded resume file (.pdf, .txt, .md) locally in the browser.
 */
export async function extractResumeTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type === 'text/plain') {
    return await file.text();
  }

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const latin = new TextDecoder('latin1').decode(buffer);
    const sections: string[] = [];

    const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match: RegExpExecArray | null;
    while ((match = streamRe.exec(latin)) !== null) {
      const start = match.index + match[0].indexOf(match[1]);
      const end = start + match[1].length;
      const rawSlice = buffer.slice(start, end);
      const header = latin.slice(Math.max(0, match.index - 200), match.index);
      const isFlate = /\/FlateDecode/.test(header);
      const decodedBytes = isFlate ? await inflateBytes(rawSlice) : rawSlice;
      const text = new TextDecoder('latin1').decode(decodedBytes);
      if (text.includes('Tj') || text.includes('TJ')) {
        const extracted = extractTextOperators(text);
        if (extracted) sections.push(extracted);
      }
    }

    return sections.join('\n').trim();
  }

  throw new Error('Unsupported file type. Please upload a .pdf, .txt, or .md file.');
}
