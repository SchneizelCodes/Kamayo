# Kamayo website handoff for Claude

December 6, 2026 · Asia/Manila

## Paste this into Claude

> Continue Kamayo from the existing checkout at `C:/Users/joshu/Documents/GitHub/Apps/Kamayo`. Read `AGENTS.md`, this handoff and `docs/HANDOFF.md`. Joseph and Marcus's recording work is complete per my update. Start by reviewing the live website and the local production build, then implement the highest-priority website and UI improvements locally. Show me what was wrong, what you changed, and before/after screenshots at phone and desktop sizes. Keep guest practice, signer playback, and the existing FSL review and scoring rules intact. Leave deployment for a separate request.

## Where things stand

- **Website:** [Kamayo on Vercel](https://kamayoph.vercel.app/) is the URL in the portfolio. The live deployment could not be checked during this handoff. Compare live behavior with a production build from this checkout before deciding where a bug lives.
- **Checkout:** `main` was clean before this document was added and matched the local `origin/main` tracking ref at `c9c3657`. This identifies a repository baseline. Deployment of that commit still needs verification.
- **Joseph and Marcus:** The owner confirmed that their video work is done. The assignment record covers 40 new clips, 20 per contributor. This checkout still contains the 20 earlier greeting source clips and 43 context images. The owner’s completion update supersedes older statements that the contributors still need to film. The new files' location, inventory, permissions, FSL review and app integration still need verification. Use the [assignment list](FSL_VIDEOS_NEEDED.md) and [source manifest](FSL_SUBMISSION_40.json) to match any supplied files. If the files are outside the checkout, continue the website review while locating them.
- **Current learning behavior:** All five stages and 100 lesson/checkpoint pages open as guided practice. Only the existing orientation is assessed for XP. Content accuracy review, permission and publication are separate from the ability to open a practice page. Preserve the distinction in labels and progress displays.

## What changed in earlier updates

| Revision | What Claude should carry forward |
| --- | --- |
| `f18f5fb` and `5647ffe` | The repo moved to Next.js App Router and received privacy refinements. Earlier Vite instructions in historical notes are archived context. |
| `f01262c` and `62c90ac` | Stage 2–5 work expanded the learner experience. Stage and lesson links, cross-stage navigation, the restored illustrated dictionary cards, and supplied media/context images are part of the current baseline. |
| `dd84bde` | Signer playback moved to a stable portrait canvas with a signer-focused crop that preserves raised fingers. Keep real signer reference frames distinct from meaning/context artwork. |
| `c9c3657` | The media packaging fix replaced the runtime dependency on an ignored local cache. Build hooks generate content-hashed silent MP4, WebM fallback and WebP assets from the supplied sources. Fixed-ID endpoints redirect to those static files. The recorded local validation passed 34 tests and a production build. See [implementation history and reproduction steps](HANDOFF.md). |

## Website and UI review

1. **Start with the learner journey.** Open Home → Learn → a practice lesson → Next across a stage boundary. Open Dictionary → search in English or Filipino → open a term → play or slow a clip → switch to the reference frame or context image. Check Review, Family and Profile for navigation and consistency. On the live build, test as a guest and verify that the media request and playback actually succeed.
2. **Focus the visual hierarchy.** At phone widths, make the current lesson, next action, relevant sign video and review status immediately clear. Check whether the map/list switch and stage labels help learners find their place. Keep the illustrated dictionary identity, make search/filter and no-result states easy to use, and keep artwork secondary to the signer. On desktop, check content widths, whitespace and sidebar navigation. Maintain Kamayo's teal/cream palette and Maya companion while improving hierarchy, contrast and spacing.
3. **Check states, accessibility and media.** Use 360, 390, 768 and 1440 px, plus 200% text zoom on a phone viewport. Check scrolling, sticky navigation overlap, accessible labels, keyboard focus and focus return, light/evening contrast, reduced motion and touch targets. Inspect playback startup, stable video bounds, speed/loop/replay controls, MP4 fallback, missing media and retry. Keep controls and captions clear of hands and faces, and preserve silent signer playback.
4. **Implement the highest-impact fixes.** Record each issue with the flow, width, evidence, impact and proposed change. Fix the verified local issues that most affect learning first, using the existing components. Before/after screenshots should show the same route and state. Group broader redesign ideas separately from fixes that shipped locally.
5. **Close with verification.** From the repo run `npm.cmd test`, `npm.cmd run typecheck` and `npm.cmd run build`. Test the built site using `npm.cmd start`. If evidence needs a fresh run, use [signer presentation checks](../scripts/verify-signer-presentation.cjs) and [media UI checks](../scripts/verify-media-ui.cjs) against the local URL. Report checked flows, remaining issues, any unlocated recordings, and whether each result was observed locally or live.

## Start with these files

- [Agent instructions](../AGENTS.md), [README and run commands](../README.md), [implementation history](HANDOFF.md).
- [Learner screens](../src/main.tsx), [shared styles](../src/styles.css), [curriculum explorer](../src/components/CurriculumExplorer.tsx), [dictionary](../src/components/SignDictionary.tsx), [lesson media](../src/components/LessonMaterials.tsx), [signer player](../src/components/SignerPlayerShell.tsx).
- [Build-time media preparation](../scripts/prepare-web-media.mjs), [media manifest](../src/generatedWebMedia.json), and prior local QA in `.local/signer-presentation-qa/` and `.local/media-repair-2026-12-03/`.

Open the repo itself in Claude Desktop. If local access is requested, approve the Kamayo folder there so Claude can follow the relative file links.
