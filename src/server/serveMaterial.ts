import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { parseByteRange } from './materialsPreview';

/** The caller must choose a filename from a fixed manifest, never request path input. */
export async function serveMaterial(request: Request, filename: string, contentType: string) {
  try {
    const info = await stat(filename);
    const range = parseByteRange(request.headers.get('range'), info.size);
    if (range === 'invalid') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
    const { start, end } = range || { start: 0, end: info.size - 1 };
    const headers: Record<string, string> = {
      'Content-Type': contentType, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff',
    };
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    return new Response(Readable.toWeb(createReadStream(filename, { start, end })) as ReadableStream<Uint8Array>, { status: range ? 206 : 200, headers });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Response(null, { status: 404 });
    return new Response('Material unavailable. Please retry.', { status: 503 });
  }
}
