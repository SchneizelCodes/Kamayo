import generated from './generatedWebMedia.json';
/** Supplied filenames identify candidate meanings, not verified FSL translations. */
export interface ContributedMedia {
  id: string;
  title: string;
  filename: string;
  aliases: string[];
  concepts: string[];
  status: 'awaiting_review';
  note?: string;
  movementSteps: readonly string[];
  cropTop: number;
  posterTime: number;
}

export const MATERIAL_MEDIA_VERSION = 'signer-v3';
export const MATERIAL_FRAME = { width: 720, height: 960 } as const;

/** Observations of the supplied recordings, not an independent FSL translation. */
const observations: Record<string, { steps: string[]; poster: number; top?: number }> = {
  hello: { poster: 3.3, steps: ['The signer raises an open hand beside the face, with the palm facing the camera.', 'The raised hand moves in a short greeting wave, then starts to lower.'] },
  hi: { poster: 1.9, steps: ['The signer lifts an open hand beside the face, spreading the fingers.', 'The palm faces the camera during a small side-to-side wave, then the hand lowers.'] },
  greetings: { poster: 1.1, steps: ['The signer brings an extended index finger close to the lips.', 'The hand moves away from the mouth and outward across the space in front of the body, then lowers.'] },
  'good-morning': { poster: 3.0, steps: ['An open hand comes to the mouth while the other hand is held palm-up at chest level.', 'The upper hand moves down toward the upturned palm.', 'The signer then lifts one forearm upright while the other hand rests across the chest beneath it.'] },
  'good-noon': { poster: 3.1, top: 320, steps: ['An open hand moves from the mouth toward the other upturned palm.', 'One forearm rises upright beside the head, with the fingers pointing upward.', 'The other forearm stays horizontal beneath the raised elbow before both hands lower.'] },
  'good-afternoon': { poster: 3.2, top: 160, steps: ['An open hand moves from the mouth down toward the other palm.', 'One forearm rises while the other hand supports it near the elbow.', 'The raised palm faces forward at a slight angle, then both arms lower.'] },
  'good-evening': { poster: 4.3, steps: ['An open hand moves from the mouth toward an upturned palm at chest level.', 'The signer holds one forearm across the body and sweeps the other open hand down toward it.', 'The hands finish together in front of the body, then lower.'] },
  'good-night': { poster: 4.1, steps: ['An open hand moves from the mouth toward the opposite upturned palm.', 'One hand is held flat across the body while the other bends downward over it.', 'The signer briefly holds this two-hand position, then lowers the arms.'] },
  'how-are-you': { poster: 1.9, steps: ['The signer brings both loosely closed hands together in front of the chest and turns them through a small movement.', 'One hand then extends its index finger toward the camera.', 'Watch the questioning facial expression as the pointing hand lowers.'] },
  'im-fine': { poster: 1.7, steps: ['The signer raises an open hand in front of the upper chest, with the fingers together and angled upward.', 'The hand makes a small movement away from the chest while the signer gives a slight smile, then lowers.'] },
  'nice-to-meet-you': { poster: 2.55, steps: ['One flat hand brushes over the opposite upturned palm in front of the chest.', 'Both index fingers rise and move toward each other in the centre of the signing space.', 'The hands turn outward and move forward before returning down.'] },
  please: { poster: 1.9, steps: ['The signer places an open, flat hand against the upper chest.', 'The palm moves through a small rounded rubbing motion against the shirt, then lowers.'] },
  'thank-you': { poster: 1.7, steps: ['Both open hands rise with the fingertips close to the mouth.', 'The hands move forward together, away from the face, with the palms angled upward.', 'Both hands lower after the outward movement.'] },
  welcome: { poster: 1.8, steps: ['The signer brings one open hand close to the mouth.', 'The hand moves outward and down, turning so the palm faces upward in front of the body.', 'The hand returns to rest after this offering-like movement.'] },
  'see-you-later': { poster: 3.0, steps: ['Two extended fingers come beside the eye, then move forward away from the face.', 'The moving hand changes to an L-like shape with the thumb and index finger extended.', 'The opposite hand stays upright while the L-shaped hand turns downward beside it.'] },
  'see-you-soon': { poster: 4.8, steps: ['Two extended fingers move from beside the eye toward the space in front of the signer.', 'The signer brings the hands together near chest level, with two fingers resting against the opposite hand.', 'The recording repeats this eye-to-front movement and two-hand ending.'] },
  'see-you-tomorrow': { poster: 3.0, steps: ['Two extended fingers move from beside the eye forward toward the camera.', 'The hand closes, leaving the thumb extended, and comes beside the cheek.', 'The thumb-up hand moves forward away from the face before lowering.'] },
  'see-you-next-week': { poster: 4.8, steps: ['Two extended fingers move from beside the eye into the space in front of the body.', 'One hand stays flat and horizontal while the other hand travels across it.', 'The moving hand finishes with an extended index finger beside the flat hand.'] },
  'happy-birthday': { poster: 2.7, steps: ['Both open hands make alternating movements near the upper chest.', 'The hands lift in front of the body and move outward in succession.', 'Watch the change from the chest-level opening to the higher two-hand movement before the arms lower.'] },
  'happy-parents-day': { poster: 8.8, steps: ['This recording contains two greetings, one after the other.', 'In the first sequence, open hands move near the chest, one open hand rises beside the face, and a flat hand passes over the opposite forearm.', 'The second sequence repeats the chest-level opening, then brings a raised hand toward the forehead before the forearm movement. Replay each sequence separately to follow the change.'] },
};

const entries: [string, string, string, string[], string?][] = [
  ['hello', 'Hello', 'Hello.mp4', ['hello', 'kumusta']],
  ['hi', 'Hi', 'Hi.mp4', ['hi', 'hello']],
  ['greetings', 'Greetings', 'Greetings.mp4', ['greetings', 'pagbati'], 'Confirm whether this demonstrates a greeting or introduces the collection.'],
  ['good-morning', 'Good morning', 'Goodmorning.mp4', ['good morning', 'magandang umaga']],
  ['good-noon', 'Good noon', 'Good noon.mp4', ['good noon', 'magandang tanghali']],
  ['good-afternoon', 'Good afternoon', 'Good afternoon.mp4', ['good afternoon', 'magandang hapon']],
  ['good-evening', 'Good evening', 'Good evening.mp4', ['good evening', 'magandang gabi']],
  ['good-night', 'Good night', 'Goodnight.mp4', ['good night', 'sleep', 'gabi'], 'Review the context separately from an evening greeting.'],
  ['how-are-you', 'How are you?', 'How are you.mp4', ['how are you', 'kumusta', 'kamusta']],
  ['im-fine', "I'm fine", 'Im fine.mp4', ['im fine', "i'm fine", 'i am fine', 'mabuti', 'ayos']],
  ['nice-to-meet-you', 'Nice to meet you', 'Nice to meet you.mp4', ['nice to meet you', 'makilala']],
  ['please', 'Please', 'Please.mp4', ['please', 'pakiusap', 'paki']],
  ['thank-you', 'Thank you', 'Thank you.mp4', ['thank you', 'thanks', 'salamat']],
  ['welcome', 'Welcome', 'Welcome.mp4', ['welcome', 'maligayang pagdating'], 'Confirm whether the intended meaning is a welcome greeting or a response to thanks.'],
  ['see-you-later', 'See you later', 'See you later.mp4', ['see you later', 'mamaya', 'paalam']],
  ['see-you-soon', 'See you soon', 'See you soon.mp4', ['see you soon', 'hanggang sa muli']],
  ['see-you-tomorrow', 'See you tomorrow', 'See you tomorrow.mp4', ['see you tomorrow', 'bukas']],
  ['see-you-next-week', 'See you next week', 'See you next week.mp4', ['see you next week', 'susunod na linggo']],
  ['happy-birthday', 'Happy birthday', 'Happy Bday.mp4', ['happy birthday', 'birthday', 'kaarawan']],
  ['happy-parents-day', "Mother's Day and Father's Day", 'Happy mothers & father day.mp4', ['mothers day', 'fathers day', 'parents'], 'Two greetings share one file. An educator must mark separate segment times; this does not supply standalone mother/father signs.'],
];

export const contributedMedia: ContributedMedia[] = entries.map(([id, title, filename, aliases, note]) => ({
  id, title, filename, aliases, note, status: 'awaiting_review',
  concepts: id === 'happy-parents-day' ? ['happy-mothers-day', 'happy-fathers-day'] : [id],
  movementSteps: observations[id].steps,
  cropTop: observations[id].top ?? 480,
  posterTime: observations[id].poster,
}));
export const getContributedMedia = (id: string) => contributedMedia.find(item => item.id === id);
type WebClip = { mp4: string; webm: string; poster: string };
export const getWebClip = (id: string) => (generated.clips as Record<string, WebClip>)[id];
export const materialVideoUrl = (id: string) => getWebClip(id)?.mp4 || `/api/materials/${encodeURIComponent(id)}?v=${MATERIAL_MEDIA_VERSION}`;
export const materialWebmUrl = (id: string) => getWebClip(id)?.webm;
export const materialPosterUrl = (id: string) => getWebClip(id)?.poster || `/api/materials/${encodeURIComponent(id)}?image=poster&v=${MATERIAL_MEDIA_VERSION}`;
