/** Supplied filenames identify candidate meanings, not verified FSL translations. */
export interface ContributedMedia {
  id: string;
  title: string;
  filename: string;
  aliases: string[];
  concepts: string[];
  status: 'awaiting_review';
  note?: string;
}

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
}));
export const getContributedMedia = (id: string) => contributedMedia.find(item => item.id === id);
export const materialVideoUrl = (id: string) => `/api/materials/${encodeURIComponent(id)}`;
export const materialPosterUrl = (id: string) => `/api/materials/${encodeURIComponent(id)}?image=poster`;
