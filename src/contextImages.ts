import manifest from './contextImageManifest.json';
import generated from './generatedWebMedia.json';

export interface ContextImage {
  id: string; title: string; filename: string; concepts: string[]; alt: string; kind: string; source: string;
}
export const contextImages: ContextImage[] = manifest;
const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export function getContextImages(concepts: string[]): ContextImage[] {
  const keys = new Set(concepts.map(normalize));
  return contextImages.filter(image => image.concepts.some(concept => keys.has(normalize(concept))));
}
export const getContextImage = (id: string) => contextImages.find(image => image.id === id);
export const contextImageUrl = (id: string) => getContextImage(id)
  ? (generated.contexts as Record<string, string>)[id] || `/api/context-images/${encodeURIComponent(id)}`
  : null;
