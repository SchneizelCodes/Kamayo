# Kamayo

An Interactive Filipino Sign Language Learning System.

## Run locally

Requires Node.js 22.12+ (verified with 24.14).

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the printed local address (normally http://127.0.0.1:3000).

```powershell
npm.cmd test
npm.cmd run build
npm.cmd start
```

## Implemented

- Next.js App Router + React + TypeScript application, with original teal/cream visual design, Maya companion, responsive desktop sidebar and mobile bottom navigation, reduced-motion support and evening mode.
- Home, 100-level map with five stages and 20 units, map/list views, review space, dictionary topic search/filtering, family relationship tree/list, profile and daily goal settings.
- Three-part FSL orientation with teaching, questions, hints, retry explanations, resumption, a first milestone and one-time 20 XP reward. It teaches no invented sign formations.
- Local preview progress in browser storage, explicitly separated from account progress. No camera, recordings, learner names, or family records are collected.
- Optional Supabase email-link sign-in, account progress loading, server-checked orientation, saved goals and sign-out. Configuration and a development database are required to exercise this mode.
- Rerunnable Supabase migration: course/prerequisite records, preferences, attempts, completions, XP ledger, review schedule, staff roles and publication audit. RLS protects private rows; trusted functions own scoring and rewards.
- Database tests execute the migration twice and check repeat rewards, answer order, retries, ownership, restricted answer keys, direct writes and staff assignment.

## Configure a development backend

1. Create your own **development** Supabase project. Review `supabase/migrations/202610260001_learning_foundation.sql`, then apply it with your normal migration workflow. This project has not applied it to any remote database.
2. Supply `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` through your local environment or an ignored `.env.local` file, matching `.env.example`. These are the project URL and public anonymous/publishable key. Never use a service-role or secret key in a public variable.
3. In Supabase Auth, enable email sign-in and allow the local origin as a redirect URL. Configure production redirect URLs separately before release.
4. Restart the dev server. Profile will offer email-link sign-in. The application does not import local preview XP into your account.
5. Sign in with separate development accounts and verify the account workflow against the deployed migration before any pilot.

The browser calls `begin_orientation` and `answer_orientation`; it cannot directly write completions or XP. The final correct answer updates completion, XP and the review record in one transaction. Row locks plus unique keys prevent repeat requests from issuing duplicate completion rewards. Production should additionally configure authentication abuse controls, monitoring and backups.

## Content status and remaining release work

### 3 December 2026: dictionary, lesson media and open practice

All five stages and 100 lesson/checkpoint pages are open for guided practice. Home lesson links open the selected lesson directly; Previous/Next controls continue through the course. Only the existing orientation currently awards assessed XP. Opening or watching practice material does not publish it as educator-approved or issue an assessed result.

The dictionary restores the earlier illustrated card layout, category filters and Filipino/English lookup. Available videos and images appear directly, without a hidden development collection. Open an entry to play a clip, select another supplied take, inspect its real reference frame, or view related context artwork. Playback keeps the full unmirrored signer frame and supports speed, replay and looping.

Twenty supplied greeting clips are prepared automatically by `predev`/`prebuild` (`scripts/prepare-web-media.mjs`). Each gets silent H.264 MP4, VP9 WebM fallback and WebP poster files at 720×960, retaining the reviewed signer-focused crop. Content hashes version the URLs. The 43 context pictures become WebP files up to 960 pixels. These generated assets live in ignored `public/media/signs/signer-v3/`; builds regenerate them from the supplied Materials folders using the pinned `ffmpeg-static` encoder. The deployed app serves static files with seeking and does not need the old `.local/materials-review/` cache or an app database. Legacy fixed-ID APIs redirect to these assets; unknown IDs return 404. Originals are preserved and contributed clips remain FSL review pending.

The 43 supplied JPEG context pictures in `Materials/Image Materials/` are indexed in `src/contextImageManifest.json`. `python scripts/index-context-images.py` refreshes that fixed manifest without renaming originals, including two truncated filenames. Images are reused by relevant dictionary entries and lessons across all 20 units. These pictures establish meaning/context; they do not demonstrate a sign. Exact-time/calendar/price labels and assessed answers still need educator authoring. No learner imagery is collected.

Remaining recordings are listed in [the 40 NEW video assignments](docs/FSL_VIDEOS_NEEDED.md). The new 40 recordings have not been supplied in this checkout. Lessons with no matching clip explain that the recording is still needed; they remain open with relevant images and their learning brief. The combined parent-holiday video is not repurposed as standalone mother/father signs.

Educator-reviewed publishing, sign-specific assessments and trusted scoring remain separate from practice visibility. Existing Supabase role/answer-key/reward protections are unchanged; full staff authoring screens, media upload, advanced assessments and the full retention scheduler are not implemented. Level 100 is not fluency certification.

Verification: 31 Vitest/PGlite tests, TypeScript and Next production build passed. `node scripts/verify-media-ui.cjs http://127.0.0.1:3016` checked the built app: actual video playback, all 20 video/poster pairs, all 43 image routes, image/reference tabs, five stages, orientation media, Home lesson links, cross-stage navigation, and 360/390/768/1440px layouts with zero overflow/page errors. Local evidence is in `.local/media-repair-2026-12-03/`. No commit, deployment, external upload or live database migration was performed.

## Project map

- `src/main.tsx`: learner screens, lesson flow and responsive navigation.
- `src/styles.css`: layout, design system, breakpoints and accessibility styles.
- `src/learning.ts`: curriculum framework and local preview mechanics.
- `src/account.tsx`: optional Supabase authentication and progress adapter.
- `supabase/migrations/`: development database foundation.
- `tests/`: learning and PostgreSQL permission/reward checks.
- `docs/HANDOFF.md`: current implementation and next steps.
