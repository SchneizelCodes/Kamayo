import path from 'node:path';
import { getContextImage } from '../../../../contextImages';
import { serveMaterial } from '../../../../server/serveMaterial';

export const runtime = 'nodejs';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const asset = getContextImage((await context.params).id);
  if (!asset) return new Response(null, { status: 404 });
  return serveMaterial(request, path.join(process.cwd(), 'Materials', 'Image Materials', asset.filename), 'image/jpeg');
}
