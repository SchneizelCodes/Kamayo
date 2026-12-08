# Kamayo game upgrade: plan and what was built (2026-12-08)

Owner request: make Kamayo feel like a real game for learning Filipino Sign Language (FSL), using Interland as the reference. Status words: **built** (in local source, tests pass), **proposed** (not built yet).

## What the research says
- **Interland** works because it is one world of floating islands, each a short themed mini-game with a light story. Kamayo already copies this shape; the gap was progression, reasons to come back and a clear first minute.
- **Duolingo's** retention comes from a few loops, not many: streaks (with a freeze so one missed day doesn't end it), weekly leagues of ~30 similar learners with promotion, gems spent in a shop, and a Practice Hub that brings back *your own mistakes*.
- **Sign language apps** (Lingvano, SignSchool, FSL Buddy) all pair video lessons with a dictionary, slow-motion replay and review games. Lingvano adds a sign mirror and Deaf teachers. FSL Buddy (Benilde) is the main FSL app and is mostly a video dictionary, so a *game* for FSL is a real gap.
- **Gamification evidence** is mixed: points, badges and leaderboards help when they support the learning goal and hurt when they replace it. Rule kept here: rewards are cosmetic, and lessons, hints and review are never behind a price.
- **Onboarding**: teach by doing, keep it short, allow skipping, and let players replay the tutorial later. A mascot guide (Paimon in Genshin Impact) is a proven pattern.

## Built in this batch
| Area | What changed |
|---|---|
| Blurry/striped signer video | The level's signer clip was a WebGL texture: shrunk without mipmaps and run through ambient occlusion, which left stripes and blur. It also suspended the whole scene while loading, which is why a level could show a blank world. It is now a real `<video>` placed in 3D with a CSS transform: full resolution, and it no longer blanks the scene. |
| Locked progression | Level N opens when level N−1 is cleared; an island opens when every level on the island before it is cleared. Locked islands are grey with a 🔒 tag; locked stones show 🔒. Settings has **Open every level** for teachers and demos. |
| Review grove (replaces the Sign book) | A full-screen grove of floating cards, one per signer clip, each with a bobbing speech bubble ("Thank you!" + Filipino lookup word). **Needs review** lists signs you missed, most-missed first. A card opens a big player with 0.5×/0.75×/1× speed and a quick check; a right answer takes it off the list. Cards from unopened islands stay wrapped. |
| Maya recommends review | When a round is missed twice, Maya says she saved that sign to the grove and offers **Watch it now**. After a level with misses she offers **Review now**. |
| Time of day | Morning, afternoon, evening and night skies (sky colours, sun or moon, lights, fog, clouds; stars and fireflies at night), or **Auto** from the Manila clock. Quick toggle in the top bar, full picker in Settings. |
| Music playlist | 124 tracks from the Studio music library behind the Nox and Stickman Tales videos, plus "Pages together". Grouped by mood, with repeat-one / same-mood / whole-list play. Left out: One Piece music (known copyrighted), 2–5 s stings, and one track marked "check source". Built by `scripts/build-music-playlist.py`. |
| Currency, rank, shop | Shells 🐚: 10 per star + 5 per new level, recomputed from stars so storage edits can't inflate them. Ranks: Iron → Bronze → Silver → Gold → Platinum → Diamond → Champion by levels cleared. **Tiangge**: a 3D market stall where 9 cosmetic items turn on pedestals and Maya tries each one on (party hat, salakot, flower crown, sampaguita lei, banig scarf, balloon, parol buddy, mini jeepney, banderitas flags over the hub). Some unlock after 10/15/20/30 levels. |
| Week board | Hub side panel: rank, XP per day this week, and a small league. Demo mode has no accounts, so the other names are clearly labelled practice bots. |
| First screen | Says "Filipino Sign Language · FSL" and "Learn Filipino Sign Language by playing" (plus Filipino), loops the team's real **Hello** clip with a "Hello! / kumusta" bubble, shows a loading bar for the 3D world, and the page title now names FSL. |
| Tutorial | 8 skippable steps with Maya flying to each part (islands, stones, how a level works, top bar, review grove, settings), a ring around the thing being explained, and **Play Level 1** at the end. Replay from Settings → How to play. |

## Proposed next (not built)
1. **Accounts-backed leagues**: real weekly leagues of ~20 learners (class code for teachers), promotion and demotion, once Supabase sign-in is back on.
2. **Streak shield ("Pahinga pass")** bought with shells, and a weekly vacation mode.
3. **New round types** that are more game than quiz: match pairs (clip ↔ word), "spot the sign" (two clips, which one is *thank you*), speed round with a timer, and a story round per island built from the context pictures.
4. **Island mini-games, Interland style**: one signature mini-game per island (e.g. jeepney route on Island 4) reusing the same reviewed clips.
5. **Daily quests** ("Review 3 signs", "Get a 3-star level") that pay shells.
6. **Sign mirror** (camera practice) only after a privacy review: camera footage is personal data and must never be stored.
7. **Integrate the 35 new contributor recordings** after matching them to the 40 assignment IDs, so more islands have real clips.
8. Done 2026-12-08: the mascot is EEVEE, a maya bird (Philippine tree sparrow).

Content rule unchanged: clip meanings are the signer's labels, awaiting review by a fluent Deaf FSL signer, and Kamayo never describes how a sign is made.
