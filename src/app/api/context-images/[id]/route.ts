import { getContextImage } from '../../../../contextImages';
import generated from '../../../../generatedWebMedia.json';

export const runtime = 'nodejs';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const asset = getContextImage((await context.params).id);
  if (!asset) return new Response(null, { status: 404 });
  const target = (generated.contexts as Record<string, string>)[asset.id];
  if (!target) return new Response('Context images were not prepared during the build.', { status: 503 });
  return Response.redirect(new URL(target, request.url), 307);
}
