# Kamayo implementation handoff

## 2026-12-07 - demo mode, game loop and the 3D world (Claude)

What changed:
- Demo mode is on by default (`src/demo.ts`; turn off with `NEXT_PUBLIC_KAMAYO_DEMO=off`). No Supabase client is created, the sign-in form is disabled, and progress stays in the browser. Reset demo clears every `kamayo-*` key.
- In demo mode on capable devices, the whole app is one 3D world (`src/components/world/`): live opening (crane through clouds, islands rise, Maya flies in) with the guest start on the title card, island hub (desktop wide shot, phone carousel), islands with 20 stepping-stone levels, levels played on the island edge, sign-book library hut, unit and island celebrations, player level, XP bar and combo bonus.
- All 100 levels are playable from existing material only (`src/game/rounds.ts`): supplied clips without review notes, context pictures, Filipino lookup words. Level 1 is the orientation. Guest stars and XP: `src/game/state.ts` (`kamayo-game-v1`, XP recomputed from stars).
- Landmarks are Blender models (`scripts/blender/landmarks.py` -> `public/world/models/*.glb`, Meshopt, 220 KB total). Islands, grass and 3D Maya are built in code.
- Fallbacks: no hardware WebGL (SwiftShader/llvmpipe/software or a major performance caveat) -> the 2D game; demo off -> the earlier intro film, sign-in page and pages. `?webgl` forces 3D for testing.

Speed rules applied from the vault (Making an animated portfolio fast; Home page speed and the server first screen): hardware-only WebGL, world mounted after idle, models preloaded then, effects only at 1024 px and wider, DPR capped at 1.4 on phones, rendering paused while a panel is open, automatic drop to low quality when the frame rate falls.

Checks: 66 tests, TypeScript, production build; Playwright with forced WebGL at 1280x720 and 390x844 through opening, hub, library, island, level, combo and unit celebration. Not yet measured: Lighthouse on the deployed site, real phones, real GPU frame rate.

Still open: FSL review of every clip, 35 new recordings not yet in the media build, Blender island bodies, island-clear cutscene polish.

## 2026-12-03 - deployment media repair (supersedes local-cache serving below)

Live `/api/materials/hello?v=signer-v2` returned 404: the previous server route depended on an ignored `.local` cache absent from Vercel builds. This was a deployment packaging failure, unrelated to learner sign-in or a database. Guest access stays unchanged.

`predev` and `prebuild` now run `scripts/prepare-web-media.mjs`. The pinned `ffmpeg-static@5.2.0` encoder produces 20 silent, cropped 720×960 H.264 MP4 / VP9 WebM / WebP poster sets and 43 resized WebP context pictures. Content-hashed static files are generated in ignored `public/media/signs/signer-v3/`; `src/generatedWebMedia.json` is the tracked URL manifest. Original Materials files are needed at build time, not runtime. Fixed-ID APIs redirect to static files and reject unknown IDs. Failed encodes cannot become completed cache entries. Do not restore the old cache-dependent route.

Following the verified Tindero promo-video pattern, the player prefers MP4 with WebM fallback, reserves its canvas, uses a WebP poster and `preload="none"`. Explicit recovery handles failed MP4 playback. Both files contain no audio tracks; muted playback remains enforced. Existing clip-specific observations and FSL review labels are preserved.

Validation: 34 tests and the production build pass. Headless Edge verifies 12 dictionary/lesson viewport combinations, actual playback, stable bounds, 20 clip/poster pairs, poster failure/retry, and MP4 failure→WebM recovery. The built app passes with `.local/materials-review` temporarily absent and restored afterward. All 40 generated video streams decode with no errors and no audio tracks, with matching durations and 720×960 dimensions; combined video size is 23.32 MB. Evidence: `.local/signer-presentation-qa/VERIFICATION.json`, `.local/web-media-verification.json`, `.local/deployment-build.log`. Reproduce with `node scripts/verify-signer-presentation.cjs <url>` and `python scripts/verify-web-media.py` (the latter uses the local Studio FFmpeg tools).

Publishing remains outstanding: Vercel CLI reports expired hosting authorization. This does not require an app login or database. No commit, push, deployment or original-recording upload was performed in this batch. Verify the live site again after an authorized deployment; local success does not establish live success.

## 2026-12-03 - stable, silent signer-focused playback and movement notes

Supersedes the full-frame, audible 720x1280 previews below. All 20 contributed clips now have silent H.264 720x960 derivatives and matching posters under ignored `.local/materials-review/signer-v2/`. Originals are preserved. `scripts/inspect-materials.mjs` removes reviewed unused headroom (480 source pixels normally; 320 for Good noon and 160 for Good afternoon to preserve raised fingers), retains the complete bottom and width, and pads to a shared 3:4 canvas. It maps video only (`-an`), validates dimensions/audio absence/duration, and takes each poster from the processed clip at a reviewed gesture timestamp. It uses per-file source/crop signatures for cache invalidation. Set `FFMPEG_PATH` and `FFPROBE_PATH` to a full installed build when regenerating, then run `node scripts/inspect-materials.mjs` from the repo root.

The fixed-ID API serves only these derivatives, with no fallback to audible originals. Versioned URLs bypass earlier browser caches. `SignerPlayerShell` reserves one canvas before metadata/poster/playback, uses absolutely fitted media, and remains muted. Both dictionary and lesson reference views use the processed posters; reference-image failure has a retry state. Clip-specific `movementSteps` in `src/materials.ts` replace the generic framing checklist. Descriptions are literal observations from twelve spaced source samples per recording, not newly verified FSL translations; the existing review-pending status remains.

Checks passed: 34 tests, TypeScript, production build, and development/built-app headless Edge checks. Twelve context/viewport combinations cover dictionary, orientation and regular lesson playback at 360/390/768/1440px; pre-metadata, loaded and playing player bounds remain stable. All 20 video/poster pairs respond correctly; FFprobe confirms no audio tracks and 720x960 output. Playback, speed, notes toggles, clip switching, reference loading and forced-image-error recovery pass without page errors. Evidence: `.local/signer-presentation-qa/VERIFICATION.json` and screenshots; reproduction: `node scripts/verify-signer-presentation.cjs <local-url>`. No deployment, commits or live backend changes.

## 2026-12-03 - repaired media visibility, dictionary design and stage access

Owner reported missing dictionary/lesson videos, degraded dictionary design and locked stages. Restored the original dictionary card/category layout from the earlier version, now with real video thumbnails, direct playback and context images. Removed the development-only switch at both the player and fixed-ID media route. This intentionally supersedes the older localhost-development-only preview described below; FSL review/assessed XP status is unchanged.

All 100 lesson/checkpoint pages are accessible as guided practice, including stages 2-5. Shared `LessonMaterials` renders actual clips, source reference frames and matching artwork in dictionary details, curriculum dialogs and the orientation itself. Home lesson links and Previous/Next navigation work across stage boundaries. No unreviewed viewing is counted as assessed production or given XP. Existing Supabase migrations, role protections and orientation scoring are unchanged.

Indexed all 43 supplied JPEGs from `Materials/Image Materials/` using `scripts/index-context-images.py` -> `src/contextImageManifest.json`. The original truncated family/week filenames are mapped, not renamed. Every image maps to at least one curriculum unit; all 20 units have context support. Context pictures are not signing demonstrations. Do not infer disability, handshapes, fingerspelling or interpreter access from generic generated artwork. Do not substitute the holiday clip for standalone parent signs.

Twenty existing H.264 greeting copies and source-frame posters remain in `.local/materials-review/`, with original videos preserved. The 40 NEW assigned recordings remain outstanding in this checkout. Later lessons identify absent recordings rather than making up clips. APIs accept fixed manifest IDs only and preserve seeking/416 responses; unknown IDs return 404. The image API serves only registered JPEG filenames. Keep the original Materials folders and generated video cache present for local production serving; this batch did not deploy or upload them.

Validation: 31 Vitest/PGlite tests; TypeScript; Next production build. Headless Edge QA on the built server at port 3016 confirmed actual 720x1280 playback and speed controls, all 20 video/poster pairs, 43 image routes, reference/context tabs, five accessible stages, orientation media, direct Home lesson access and next-lesson crossing stage 1 to 2. Viewports 360/390/768/1440 have zero horizontal overflow and zero page errors. Evidence: `.local/media-repair-2026-12-03/UI_VERIFICATION.json` plus before/after/lesson/player screenshots. Run with `node scripts/verify-media-ui.cjs <local-url>`. Browser QA is local, not a real-device or FSL-accuracy assessment. No commits, deployment or live database operations.

## 2026-12-01 — corrected: 40 NEW recordings, separate PDFs

Owner clarified that none of the past materials count toward the 40. Corrected `FSL_SUBMISSION_40.json` and the working Markdown to 40 unique new recordings, 20 per contributor, excluding the 17 previously assigned supplied-clip targets. `scripts/create-new-recording-pdfs.py` creates two independent two-page PDFs with 20 clickable references each: `output/pdf/Kamayo_Marcus_Pedro_20_New_Videos.pdf` and `Kamayo_Joseph_Manlapaz_20_New_Videos.pdf`. All four rendered pages passed visual inspection; checks confirm 20 items per PDF and no cross-assignment overlap. The prior mixed existing/new scope is superseded. App code and sign-review requirements are unchanged.

## 2026-12-01 — current 40-video college submission plan

Owner reduced the recording request from 427 entries to exactly 40 for the near-term submission, split into two sets of 20. `docs/FSL_SUBMISSION_40.json` is the current assignment source; `docs/FSL_VIDEOS_NEEDED.md` now lists those 40, with references and supplied/new status. Five compact sections have eight clips each, four per contributor. The dictionary reuses the same set; no separate dictionary filming batch is requested. Seventeen matching originals exist in `Materials/Basic greeting FSL/`; 23 recordings are new.

`scripts/create-submission-video-pdf.py` creates the four-page PDF under `output/pdf/`, with two pages per assignment owner and 40 clickable reference links. All pages were rendered with PyMuPDF and visually inspected; count/link checks pass. The full 427-entry list is retained under `docs/archive/` only. The legacy generator now writes there when the 40-video source exists, preventing accidental restoration of the larger recording requirement. The full historical CSV/review data is preserved.

This changes collection/assignment scope, not the implemented application stage IDs, 100-level roadmap, sign-review gates or scoring. The compact five-section sequence is a submission plan, not a completed advanced course. No commit, deployment or external sending occurred.

## 2026-12-01 — reference coverage for every video request

Expanded the reference map to 38 public sources and regenerated the simple list: all 427 requests now have guidance links. Primary-reference types: 362 topic-video/lesson entries, 25 practice models, 10 signed-story models, 2 contextual topic guides and 28 authoring guides. Authoring guides are explicitly labeled **not sign demonstrations**. These counts describe guidance coverage, not verification of every exact sign/segment. University-hosted videos and primary authoring/assessment sources are used where a suitable exact YouTube example was not established.

New `docs/FSL_REFERENCE_COVERAGE.csv` gives one row per request, source type, URLs and verification limit. Sources include USTP/DAMOR episode pages, creator-published Rai Zason tutorials, UP occasional greetings, Benilde assessment design and TESDA FSL context/grammar guidance. Some self-introduction source media is described by its publisher as mirrored; reviewers must confirm orientation before using it as a filming guide. No sign formations were invented, no footage was downloaded and no rights/approval are inferred from links. The original CSVs, image list and app code remain unchanged.

## 2026-12-01 — simplified video list with topic references

Owner requested `"Filename.mp4" - Demonstrate ... Use this YouTube video link as a reference`. All 427 entries now use short wording. Added `docs/FSL_VIDEO_REFERENCES.json` and `FSL_VIDEO_REFERENCE_NOTES.md`; 165 entries have topic links from publisher/creator descriptions (UP greetings, Rai Zason school/food, and the basic-topic guide linked by TulaySenyas). Individual signs/timestamps and FSL accuracy are not universally verified; the list explicitly distinguishes topic references and marks missing references. Assessments remain educator-authored. `scripts/create-readable-material-lists.py --videos-only` updates the video list without changing the image list or CSV/review data. No app code or instructional publication changed.

## 2026-12-01 — readable collection lists and image-use examples

Owner found the CSV difficult to locate and requested separate video/image filename-description lists. Added `docs/FSL_VIDEOS_NEEDED.md` (all 427 existing planning requests, missing/supplied-review status) and `docs/FSL_IMAGES_NEEDED.md` (46 contextual picture requests, 327 video-derived reference suggestions, optional sheets and current/proposed use). `scripts/create-readable-material-lists.py` generates these from the existing CSV without modifying source/review data and checks request counts and unique filenames. Added discoverable links at the top of `FSL_MATERIALS_NEEDED.md`.

Built-in imagegen created `docs/examples/Water_context_FSL.png` and `Kamayo_reference_image_example.png`, with prompts in `IMAGE_GENERATION_PROMPTS.md`. The standalone picture teaches the meaning of water; it does not demonstrate a sign. The UI image is explicitly a concept mockup. Context pictures, real reviewed video frames and optional frame sequences have different jobs. Existing local contribution preview has video/reference tabs; a unified published water view and picture-based lesson checks remain proposals. No app code, sign publication, learner records, commits or deployment changed in this documentation batch.

## 2026-12-01 — stages, dictionary and supplied greeting collection

Implemented locally, uncommitted. Current app is **Next.js App Router**, not the Vite architecture described in historical entries below. `README.md` now uses the current start commands, port and `NEXT_PUBLIC_SUPABASE_*` configuration names.

- `src/curriculum.ts`: five stage briefs, 20 units, 80 named teaching lessons plus 20 checks, goals, activities, contextual scenes and material requirements. `learning.ts` derives the existing stage/unit/level exports from this data; only orientation remains published.
- `CurriculumExplorer.tsx`: each Stage 2–5 level opens a lesson/assessment plan, stage outcomes and per-unit supplied candidate counts. Home stage buttons select the corresponding stage. Plans never complete levels or award XP.
- `dictionary.ts` / `SignDictionary.tsx`: deduplicated concept/example catalogue, English/Filipino lookup, stage and contributed-video filters, paging, material requests and video/image detail support. Media selection requires the matching published concept and edition; reviewed images also need descriptions.
- `materials.ts`: 20 filename-derived video records. All await FSL review and contributor permission. Combined holiday clip is not silently treated as mother/father vocabulary.
- `scripts/inspect-materials.mjs`: FFprobe inventory, 20 reference JPGs and H.264/AAC preview copies, kept in ignored `.local/materials-review/`; original HEVC files are unchanged. All originals are 1080×1920, about 97 seconds / 77.9 MB combined. Preview copies are 720×1280 and 16.3 MB, with duration/aspect ratio checked.
- `/api/materials/[id]`: fixed-ID allowlist and byte-range streaming on loopback **development** only; production 404s for video and poster. No contributed media was copied into `public/`.
- `SignerPlayerShell`: explicitly labeled local review mode, portrait fit, state reset on source change, existing slow/loop/replay controls, and native play events consistent with custom play controls. Review previews never emit assessed evidence.
- `docs/FSL_MATERIALS_NEEDED.md` and two generated CSVs: sourced production brief, 427 editable request slots (327 concept/examples, 80 contexts, 20 checks), and a 20-row supplied-media review sheet. These are proposed English prompts for an educator to revise, not 427 distinct FSL signs or a fixed minimum recording count.

Verified: **23 Vitest/PGlite tests**, TypeScript check, Next production build; all 20 local video byte-range and JPG requests; invalid range 416 and unknown ID 404; production home 200 and contributed video/poster 404. Source images were sampled in a contact sheet; this is technical inspection, not FSL accuracy/framing certification. Local evidence: `.local/materials-review/{inventory.json,http-qa.json,contact-sheet.png}`. Browser interaction/responsive inspection is pending: browser host unavailable, and selecting an existing unrelated Chrome window was rejected by automatic approval review. No visual pass is claimed.

Next: have a Deaf FSL educator review/revise the language, lesson scripts, translations, variants and assessment keys; complete contributor permission/credit references; supply repair/introductions first, then Stage 2 onward. Build the guarded server-side activity/publication engine before opening sign lessons. No database changes, commit, push or deployment were performed. Do not replace independent assessment footage with the same labeled teaching clip.

Memory validation: six edited Kamayo notes pass direct title/frontmatter/notice checks; both new notes have reciprocal links to at least two existing notes. Vault dry run: 599 active runtime notes / 2,128 sections / zero findings (Kamayo notes are excluded from that loader and checked directly). The global notice check reports two pre-existing unrelated omissions; those files were not edited. Graphify remains unavailable in the active Python interpreter.

## 2026-11-12 reconciled implementation checkpoint
Extended follow-up: fixed `.bottom-nav button` label collisions under `200%` mobile text enlargement (`src/styles.css`: `min-width: 0; overflow: hidden` + span `text-overflow: ellipsis`, leaving `100%` mobile intact; remaining `3px` horizontal extent on `390px` at `200%` is `.sprout` SVG stroke overhang). Verified `npm.cmd test` (`8` tests) + `npm.cmd run build`, normal-motion keyboard `Tab`/`Enter` orientation completion (`FIRST STEP, TAKEN`), `0px` desktop `200%` zoom overflow, sound regression (`check-sound.cjs`), and full asset/SFX provenance (`../../output/three-brand-redesign-implementation/PROVENANCE.md` & `PUBLIC_ASSET_INVENTORY.json`).
Continuation: corrected mobile-menu Escape/focus/outside close, reduced-motion page navigation, desktop toggle visibility and text-enlargement sidebar/header reflow. Eight tests, TypeScript/Vite build, dialog/keyboard and defined learning flows pass. See `../../output/three-brand-redesign-implementation/ACCESSIBILITY_AND_INTERACTION_BATCH.md`; the combined source snapshot is now 69 files. Remaining whole-programme checks are listed there.
The owner clarified that the redesign edits came from another session, not an active Antigravity assignment. Preserved them and corrected mobile hero clipping, tablet navigation overflow and active-cue mute/hidden-page behaviour. Eight tests, TypeScript/Vite build and defined production-browser orientation/retry/content-gate/audio-control checks pass at 360/390/768/1440px. Read `../../output/three-brand-redesign-implementation/RECONCILIATION.md`, `RECONCILED_REVIEW.html` and `ANTIGRAVITY_CONTINUE.md`. FSL media review, real-device/audio/performance and wider integration remain; no content unlock, deployment or learner-record export. Earlier planning-only status below is historical.

## 2026-11-12 proposed desktop/mobile redesign
Owner assigns Codex/Antigravity implementation, Claude final review/refinement. Read `../../output/three-brand-redesign-plan/START_HERE.md` and its Kamayo brief. This batch produced a source-grounded plan and concept preview only. Application/content/backend/deployment remain unchanged. Next: actual route baselines, readable type/reflow, focused available-learning flow and complete visual feedback; preserve fluent FSL content review and preview/account boundaries. The historical status below is dated and needs verification against the present public build before public case-study claims.

Date: 2026-10-26. Status: local foundation; unpublished.

## User direction

Use the name **Kamayo: An Interactive Filipino Sign Language Learning System**. Build responsive mobile and desktop layouts inspired by the supplied playful game and learning app references. The supplied specifications propose React + TypeScript + Supabase, 100 levels, five stages, 20 units, five-level checkpoints and 20-level stage assessments. Release content in reviewed batches; completing Level 100 is not fluency certification.

## Built

Original responsive learner application, orientation lesson, local progress, optional Supabase account adapter, and a tested database foundation. See README for exact scope and setup. The initial orientation awards 20 XP once; retries and revisits do not issue duplicate rewards. No fabricated FSL sign demonstrations are included. All sign lessons remain upcoming. No learner records, images, recordings or secrets were seeded or added to source.

## Verification

The first implementation passed seven Vitest tests and a TypeScript/Vite production build. The migration runs twice in PGlite and its permissions are checked using authenticated roles. Final pass: seven tests passed, TypeScript/Vite build passed, local HTTP returned 200. Shared vault dry run: 444 notes, 1422 sections, zero findings; five Kamayo notes additionally passed direct title/frontmatter/link checks because Kamayo is excluded from the runtime loader. Live Supabase integration is unverified because no development project configuration was provided. Browser automation could not inspect the preview: no browser connector was available, and native Opera app approval timed out. Responsive CSS is implemented but visual QA remains outstanding.

## Next implementation batch

1. Configure a development Supabase project and exercise email-link authentication, progress loading, sign-out and server scoring with two accounts.
2. Obtain fluent FSL review of orientation text, curriculum outcomes, initial lesson scripts, and contributed sign videos with permission.
3. Add versioned media/activity authoring and staff review UI before opening any sign level. Expand server scoring with protected keys and transaction tests for each activity type.
4. Add skill-based review responses and retention intervals, tested for repeat/replayed requests. The foundation currently schedules the first orientation review only.
5. Perform visual and keyboard QA at 360, 390, 768, 1024 and 1440 pixels, then test real phone video playback after approved media exists.

## Shared memory

Vault workflow, Kamayo start/handoff, building-blocks map, graph note and relevant shared guidance were read. Graphify query failed because the active Python has no `graphify` module. Updated external Kamayo start/handoff plus three linked implementation notes with permitted filesystem access. Notes remain local, uncommitted and unsynced. The vault dry run passed; direct Kamayo Markdown checks passed.


## Antigravity expansion & verification batch (2026-11-12)
- Added reviewed-content/variant/evidence contract (`src/contentContract.ts`), accessible below-frame player shell (`src/components/SignerPlayerShell.tsx`), and idempotent SQL migration (`supabase/migrations/202611120001_content_contract_and_evidence.sql`).
- Wired `List view` / `Path view` toggle on Home, `'Repair'` topic domain + Filipino/English lookup aliases + player preview on Dictionary, Orientation Step 2 framing preview, 5-tier evidence labels on `Review`, and fixed `.mini-path` 200% text-zoom layout + `.secondary-button` icon spacing in `src/styles.css`.
- Verification after final edit: `npm.cmd test` (`2` files / `11` tests pass including idempotent PGlite SQL checks), `npm.cmd run build` exit `0`, Playwright `14/14` checks pass across `360–1440px` and `390px @ 200% text` (`output/kamayo-learning-expansion-research-2026-11-12/KAMAYO_IMPLEMENTATION_REPORT.json`).
- Handoff & Claude review checklist: `output/kamayo-learning-expansion-research-2026-11-12/ANTIGRAVITY_EXPANSION_NOTES_AND_IMPL.md`. `Levels 2–100` stay `upcoming` until fluent Deaf FSL review & media licensing.
- Full cross-product Codex + Antigravity compilation & finishing pass (`2026-11-12`): `output/CLAUDE_FULL_REVIEW_COMPILATION_2026-11-12.md` (includes `Reset search & filter` Dictionary polish and `15/15` Playwright verification).
