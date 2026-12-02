"use client";
import React, { useState } from 'react';
import { ArrowRight, Image as ImageIcon, Search, Video, X } from 'lucide-react';
import { curriculum } from '../curriculum';
import { searchDictionaryPlan, type DictionaryPlanEntry } from '../dictionary';
import { contributedMedia, materialPosterUrl } from '../materials';
import { getContextImages, contextImageUrl } from '../contextImages';
import { ContentDialog } from './ContentDialog';
import { LessonMaterials } from './LessonMaterials';

const PAGE_SIZE = 12;
const categories = ['All signs', 'Greetings', 'Family', 'Everyday', 'Repair'];
function domain(entry: DictionaryPlanEntry) {
  if (/family|parents|siblings/i.test(entry.unit)) return 'Family';
  if (/^(excuse me|sorry|again please|slower please|I do not understand|help|repeat|slow|yes|no)$/i.test(entry.title)) return 'Repair';
  return entry.stage === 0 ? 'Greetings' : 'Everyday';
}
function EntryArtwork({ entry }: { entry: DictionaryPlanEntry }) {
  const [failed, setFailed] = useState(false);
  const image = getContextImages([entry.title])[0];
  const src = entry.mediaIds.length ? materialPosterUrl(entry.mediaIds[0]) : image ? contextImageUrl(image.id)! : null;
  const topic = domain(entry).toLowerCase();
  return <div className={`dictionary-art entry-art ${entry.mediaIds.length ? 'entry-art--video' : ''}`}>
    {src && !failed ? <img className="entry-art-image" src={src} alt={entry.mediaIds.length ? `${entry.title}: frame from the contributed video` : image!.alt} loading="lazy" onError={() => setFailed(true)}/> : <img src={`/visual/medallions/topic-${topic}.webp`} alt="" width={76} height={76}/>}
    {entry.mediaIds.length > 0 && <span className="entry-play"><Video size={20}/><span className="sr-only">Video available</span></span>}
  </div>;
}
export function SignDictionary() {
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState<number | null>(null);
  const [category, setCategory] = useState('All signs');
  const [availability, setAvailability] = useState('available');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<DictionaryPlanEntry | null>(null);
  const resetPaging = () => setLimit(PAGE_SIZE);
  const matches = searchDictionaryPlan(query, stage, availability === 'video')
    .filter(entry => category === 'All signs' || domain(entry) === category)
    .filter(entry => availability === 'all' || (availability === 'available' && query.trim()) || entry.mediaIds.length || getContextImages([entry.title]).length)
    .filter(entry => availability !== 'image' || getContextImages([entry.title]).length)
    .sort((a, b) => Number(Boolean(b.mediaIds.length)) - Number(Boolean(a.mediaIds.length)));
  const reset = () => { setQuery(''); setStage(null); setCategory('All signs'); setAvailability('available'); resetPaging(); };
  return <>
    <label className="search-box"><Search size={20}/><span className="sr-only">Search Filipino or English signs and phrases</span><input placeholder="Find a word or phrase: hello, salamat, family…" value={query} onChange={e => { setQuery(e.target.value); resetPaging(); }}/>{query && <button type="button" className="icon-button" onClick={() => { setQuery(''); resetPaging(); }} aria-label="Clear search"><X size={16}/></button>}</label>
    <div className="filter-tabs dictionary-categories" aria-label="Dictionary categories">{categories.map(value => <button key={value} type="button" className={category === value ? 'selected' : ''} aria-pressed={category === value} onClick={() => { setCategory(value); resetPaging(); }}>{value}</button>)}</div>
    <div className="dictionary-filters"><label>Stage<select aria-label="Dictionary stage" value={stage ?? 'all'} onChange={e => { setStage(e.target.value === 'all' ? null : Number(e.target.value)); resetPaging(); }}><option value="all">All stages</option>{curriculum.map((s, i) => <option key={s.title} value={i}>Stage {i + 1} · {s.title}</option>)}</select></label><label>Show<select aria-label="Dictionary media" value={availability} onChange={e => { setAvailability(e.target.value); resetPaging(); }}><option value="available">Available media</option><option value="video">With videos</option><option value="image">With context images</option><option value="all">All entries</option></select></label></div>
    <div className="dictionary-results-heading"><p role="status">{matches.length} entries · showing {Math.min(limit, matches.length)}</p><span><Video size={16}/>{contributedMedia.length} supplied clips</span></div>
    <div className="dictionary-grid">{matches.slice(0, limit).map(entry => {
      const images = getContextImages([entry.title]);
      return <button type="button" className="dictionary-card dictionary-entry" key={entry.id} onClick={() => setSelected(entry)} aria-label={`Open ${entry.title}`}>
        <EntryArtwork entry={entry}/><div><span className="label">{domain(entry)} · Stage {entry.stage + 1}</span><h3>{entry.title.charAt(0).toUpperCase() + entry.title.slice(1)}</h3><p>{entry.aliases.filter(alias => alias.toLowerCase() !== entry.title.toLowerCase()).slice(0, 3).join(' · ') || entry.unit}</p><div className="entry-media-status">{entry.mediaIds.length ? <><Video size={15}/> Watch video</> : images.length ? <><ImageIcon size={15}/> View context image</> : 'Materials coming soon'}<ArrowRight size={16}/></div></div>
      </button>;
    })}</div>
    {matches.length > limit && <button type="button" className="secondary-button dictionary-more" onClick={() => setLimit(n => n + PAGE_SIZE)}>Show more entries</button>}
    {!matches.length && <div className="empty-search"><p>No entries match this search and filter.</p><button type="button" className="secondary-button" onClick={reset}>Reset search and filters</button></div>}
    <p className="dictionary-footnote">Context pictures explain meaning; videos show the full movement. Contributed demonstrations are available for practice while FSL review is pending.</p>
    {selected && <ContentDialog title={selected.title} onClose={() => setSelected(null)}><p className="muted-small">Stage {selected.stage + 1} · {selected.unit}</p><LessonMaterials key={selected.id} concepts={[selected.title]} mediaIds={selected.mediaIds}/></ContentDialog>}
  </>;
}
