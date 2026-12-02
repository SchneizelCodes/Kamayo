import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { getContributedMedia } from '../../../../materials';
import { canPreviewMaterials, parseByteRange } from '../../../../server/materialsPreview';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Local review only. Never publish unreviewed contributed footage through a production route. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!canPreviewMaterials(process.env.NODE_ENV, request.headers.get('host'))) return new Response(null, { status: 404 });
  const { id } = await context.params;
  const asset = getContributedMedia(id);
  if (!asset) return new Response(null, { status: 404 });
  const poster = new URL(request.url).searchParams.get('image') === 'poster';
  // Both paths come exclusively from the fixed manifest, never a user-supplied filesystem path.
  const compatibleVideo = path.join(process.cwd(), '.local', 'materials-review', `${asset.id}.mp4`);
  const filename = poster
    ? path.join(process.cwd(), '.local', 'materials-review', `${asset.id}.jpg`)
    : existsSync(compatibleVideo) ? compatibleVideo : path.join(process.cwd(), 'Materials', 'Basic greeting FSL', asset.filename);
  try {
    const info = await stat(filename);
    const range = parseByteRange(request.headers.get('range'), info.size);
    if (range === 'invalid') return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
    const { start, end } = range || { start: 0, end: info.size - 1 };
    const headers: Record<string, string> = {
      'Content-Type': poster ? 'image/jpeg' : 'video/mp4',
      'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    };
    if (range) headers['Content-Range'] = `bytes ${start}-${end}/${info.size}`;
    const stream = Readable.toWeb(createReadStream(filename, { start, end }));
    return new Response(stream as ReadableStream<Uint8Array>, { status: range ? 206 : 200, headers });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Response(null, { status: 404 });
    return new Response('Material unavailable. Please retry.', { status: 503 });
  }
}
