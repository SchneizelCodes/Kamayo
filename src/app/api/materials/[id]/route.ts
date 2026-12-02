import { getContributedMedia, getWebClip } from '../../../../materials';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Owner-supplied project media. Visibility is separate from educator approval/scoring. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const asset = getContributedMedia(id);
  if (!asset) return new Response(null, { status: 404 });
  const poster = new URL(request.url).searchParams.get('image') === 'poster';
  const media = getWebClip(asset.id);
  if (!media) return new Response('Demonstration assets were not prepared during the build.', { status: 503 });
  const format = new URL(request.url).searchParams.get('format');
  const target = poster ? media.poster : format === 'webm' ? media.webm : media.mp4;
  return Response.redirect(new URL(target, request.url), 307);
}
