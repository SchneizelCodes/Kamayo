import { curriculum } from './curriculum';
import { contributedMedia } from './materials';

export interface DictionaryPlanEntry {
  id: string; title: string; aliases: string[]; stage: number; unit: string; mediaIds: string[];
}
export const dictionaryPlan: DictionaryPlanEntry[] = [];
const known = new Set<string>();
// Written lookup aliases from the original topic dictionary, not sign-formation instructions.
const lookupAliases: Record<string, string[]> = {
  mother: ['nanay'], father: ['tatay'], sibling: ['kapatid'], grandmother: ['lola'], grandfather: ['lolo'], family: ['pamilya'],
  'again please': ['pakiulit'], 'slower please': ['dahan-dahan'], 'I do not understand': ['hindi naintindihan'], help: ['tulong'], 'excuse me': ['makikiraan'],
};
for (const [stage, brief] of curriculum.entries()) {
  for (const unit of brief.units) {
    for (const title of unit.concepts) {
      const key = title.toLowerCase();
      if (known.has(key)) continue;
      known.add(key);
      const media = contributedMedia.filter(m => m.concepts.includes(key.replaceAll(' ', '-')) || m.aliases.some(alias => alias.toLowerCase() === key));
      dictionaryPlan.push({ id: `plan-${dictionaryPlan.length + 1}`, title, stage, unit: unit.title, aliases: [...new Set([...media.flatMap(m => m.aliases), ...(lookupAliases[title] || [])])], mediaIds: media.map(m => m.id) });
    }
  }
}
export function searchDictionaryPlan(query: string, stage: number | null, suppliedOnly: boolean) {
  const q = query.trim().toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return dictionaryPlan.filter(entry => (stage === null || entry.stage === stage) && (!suppliedOnly || entry.mediaIds.length > 0) &&
    [entry.title, entry.unit, ...entry.aliases].join(' ').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
}

/** One display form for dictionary titles, used on cards and in the opened entry. */
export function displayTitle(title: string) { return title.charAt(0).toUpperCase() + title.slice(1); }
