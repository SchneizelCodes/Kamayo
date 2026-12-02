"use client";
import React, { useState } from 'react';
import { Image as ImageIcon, Video } from 'lucide-react';
import { getContextImages, contextImageUrl } from '../contextImages';
import { contributedMedia, materialVideoUrl, materialPosterUrl } from '../materials';
import { SignerPlayerShell } from './SignerPlayerShell';

export function LessonMaterials({ concepts, mediaIds = [] }: { concepts: string[]; mediaIds?: string[] }) {
  const videos = contributedMedia.filter(media => mediaIds.includes(media.id));
  const pictures = getContextImages(concepts);
  const [active, setActive] = useState(videos[0]?.id || '');
  const [view, setView] = useState<'video' | 'context' | 'reference'>(videos.length ? 'video' : 'context');
  const [picture, setPicture] = useState(pictures[0]?.id || '');
  const clip = videos.find(media => media.id === active) || videos[0];
  const artwork = pictures.find(image => image.id === picture) || pictures[0];
  return <section className="lesson-materials" aria-label="Lesson videos and images">
    <div className="lesson-media-heading"><h3>Watch, notice, practise.</h3><span>{videos.length} {videos.length === 1 ? 'video' : 'videos'} · {pictures.length} context {pictures.length === 1 ? 'image' : 'images'}</span></div>
    <div className="filter-tabs media-view-tabs" aria-label="Choose lesson media">
      {videos.length > 0 && <button type="button" className={view === 'video' ? 'selected' : ''} aria-pressed={view === 'video'} onClick={() => setView('video')}><Video size={16}/> Video</button>}
      {pictures.length > 0 && <button type="button" className={view === 'context' ? 'selected' : ''} aria-pressed={view === 'context'} onClick={() => setView('context')}><ImageIcon size={16}/> Context images</button>}
      {videos.length > 0 && <button type="button" className={view === 'reference' ? 'selected' : ''} aria-pressed={view === 'reference'} onClick={() => setView('reference')}><ImageIcon size={16}/> Video reference frame</button>}
    </div>
    {clip && view !== 'context' && <>
      {videos.length > 1 && <label className="lesson-media-select">Choose a clip<select value={clip.id} onChange={e => setActive(e.target.value)}>{videos.map(media => <option key={media.id} value={media.id}>{media.title}</option>)}</select></label>}
      {view === 'video' ? <SignerPlayerShell key={clip.id} title={`${clip.title} practice video`} src={materialVideoUrl(clip.id)} poster={materialPosterUrl(clip.id)} isContributedMedia captionsText="Watch the full signer, then replay at your own pace. The supplied label is awaiting FSL review."/> : <figure className="lesson-context-figure"><img src={materialPosterUrl(clip.id)} alt={`A frame extracted from the contributed ${clip.title} video`}/><figcaption>A reference frame from the recording. Replay the video to see the complete movement.</figcaption></figure>}
      {clip.note && <p className="muted-small">{clip.note}</p>}
    </>}
    {view === 'context' && artwork && <figure className="lesson-context-figure"><img src={contextImageUrl(artwork.id)!} alt={artwork.alt}/><figcaption>{artwork.title} · Meaning and context illustration, not a signing demonstration.</figcaption></figure>}
    {pictures.length > 0 && <div className="context-image-choices" aria-label="Context pictures">{pictures.map(image => <button type="button" key={image.id} className={view === 'context' && image.id === artwork?.id ? 'selected' : ''} aria-pressed={view === 'context' && image.id === artwork?.id} onClick={() => { setPicture(image.id); setView('context'); }}><img src={contextImageUrl(image.id)!} alt="" loading="lazy"/><span>{image.title}</span></button>)}</div>}
    {!videos.length && <p className="media-availability-note">You can explore this lesson with the context images. Its FSL recording has not been supplied yet.</p>}
    {!pictures.length && !videos.length && <p className="muted-small">This lesson is open to explore. Its demonstration and supporting images still need to be added.</p>}
  </section>;
}
