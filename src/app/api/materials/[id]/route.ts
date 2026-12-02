import { existsSync } from 'node:fs';
import path from 'node:path';
import { getContributedMedia } from '../../../../materials';
import { serveMaterial } from '../../../../server/serveMaterial';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Owner-supplied project media. Visibility is separate from educator approval/scoring. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const asset = getContributedMedia(id);
  if (!asset) return new Response(null, { status: 404 });
  const poster = new URL(request.url).searchParams.get('image') === 'poster';
  // Both paths come exclusively from the fixed manifest, never a user-supplied filesystem path.
  const compatibleVideo = path.join(process.cwd(), '.local', 'materials-review', `${asset.id}.mp4`);
  const filename = poster
    ? path.join(process.cwd(), '.local', 'materials-review', `${asset.id}.jpg`)
    : existsSync(compatibleVideo) ? compatibleVideo : path.join(process.cwd(), 'Materials', 'Basic greeting FSL', asset.filename);
  return serveMaterial(request, filename, poster ? 'image/jpeg' : 'video/mp4');
}
