"""Package existing context-picture requests as Gemini copy/paste prompts."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[2]
source=(root/'docs/FSL_IMAGES_NEEDED.md').read_text(encoding='utf-8-sig').split('## B.')[0]
items=re.findall(r'^- `([^`]+)`: (.+)$',source,re.M)
priority={'Student_context_FSL.png','Teacher_context_FSL.png','Friend_context_FSL.png','Family_relationships_context_FSL.png','Water_context_FSL.png','Food_context_FSL.png','Book_context_FSL.png','Pen_context_FSL.png','Home_context_FSL.png','School_context_FSL.png','Work_context_FSL.png','Needs_scenarios_context_FSL.png'}
base=('Create one standalone context picture for Kamayo, a Filipino Sign Language learning app. '
      'Use a clean friendly editorial illustration style, soft natural lighting, warm cream background, restrained botanical teal accents, '
      'clear silhouettes and uncluttered composition. Depict fictional people and ordinary Philippine everyday settings where relevant, without stereotypes. '
      'The subject must read clearly at small mobile-card size. Output a single square image, ideally 1024 by 1024 pixels, with comfortable margins. '
      'This picture illustrates meaning or a situation; it does not teach how to sign. Do not show sign-language demonstrations, instructional handshapes, '
      'movement arrows for signing, fingerspelling, app screens, logos or watermarks. Natural hands using objects are allowed; never pose them as sign instruction. '
      'No text or labels in the artwork: leave space for accessible labels to be added in Kamayo. Use composition as well as color to distinguish items. ')
specific={
'Family_relationships_context_FSL.png':'Show a fictional family gathered around a table: a child, a teenage sibling, two parent figures and two older adult relatives. Keep every person distinct and fully visible. Leave space beneath people for relationship labels added later. A picture alone must not be treated as proving a person\'s relationship or gender; the final labels and lesson context establish that.',
'Family_tree_context_FSL.png':'Create a simple three-generation fictional family-tree illustration with six distinct portrait nodes and clear connecting lines: two grandparent figures at top, two parent figures in the middle and two children below. Leave blank space beneath each portrait for relationship labels added later. Avoid suggesting this one arrangement represents every family.',
'Needs_scenarios_context_FSL.png':'Create four equally sized panels with clear gutters. Top left: a person at mealtime looking toward a plate, supporting hungry. Top right: a person resting after a walk, looking toward a glass of water, supporting thirsty. Bottom left: a tired person resting beside a closed study book. Bottom right: a person with a dropped bag while another person helps collect the contents. Ordinary expressions and actions only; no signing gestures. Keep each scene simple. These are context cues, not definitive visual tests of internal feelings.',
'Question_scene_context_FSL.png':'Show two fictional adults at a small school courtyard table, one reading a book, another placing a bag beside a chair, with a visible doorway and an analog clock in the background. Keep people, objects and locations visually distinct for later educator-authored who/what/where/when questions. Do not generate questions or an answer key.',
'Daily_routine_sequence_context_FSL.png':'Create five clearly separated panels, read left to right: waking up, washing at a sink, eating breakfast, studying at a desk, sleeping at night. Use the same fictional adult throughout, consistent clothing where sensible and clear day/night cues. No words or numbering; captions will be added later.',
'Week_calendar_context_FSL.png':'Create a neat calendar-card background with seven equal blank columns in one row and generous space for weekday labels added later. No letters, dates or numbers. The app will supply the accurate Monday-to-Sunday labels.',
'Today_yesterday_tomorrow_context_FSL.png':'Show three equal adjacent blank calendar cards from left to right. Give the middle card a clear outline and small marker so it can be identified without color alone. No text or dates; yesterday/today/tomorrow labels will be added by the app.',
'Clock_time_context_FSL.png':'Create a single uncluttered round analog clock face with twelve evenly spaced hour markers and two clearly distinguishable hands. Leave a clean margin. This is draft illustration only: the educator must choose the intended time and verify the hands before lesson use; accurate clock exercises are better drawn in code.',
'Community_map_context_FSL.png':'Create a simple fictional top-down neighborhood map containing five visually distinct buildings: home, school, market, clinic and public restroom. Connect them with clear streets and walking paths, with no signing diagrams or directional instruction arrows. Leave blank label areas beside the buildings. Labels and route answers will be added and checked in the app.',
'Colors_context_FSL.png':'Create eight equal clean color swatches with space underneath for app-added labels: red, blue, yellow, green, black, white, orange and purple. Add clear borders so the white swatch remains visible. No text. These are proposed illustration colors; the educator must confirm which colors the lesson uses. Accurate swatches can be created in code instead.',
'Size_shape_comparison_context_FSL.png':'Show two separated comparison groups: the same plain object in clearly small and large sizes; then a circle, square and triangle of similar visual size. Use consistent neutral color so size and shape communicate the distinction. No text; labels will be added later.',
'Same_different_context_FSL.png':'Create two separated groups. Left: two identical plain cups. Right: one cup and one ball. Keep all objects fully visible, with consistent scale and calm background. Do not use color as the only difference. No text.',
'Feelings_context_FSL.png':'Create three separated ordinary-life panels: a person enjoying a friendly visit, a person disappointed after dropping a snack, and a person looking worried at a missed bus. Use fictional adults and mild natural expressions. These illustrate possible contexts for feelings, not FSL facial grammar or uniquely correct emotion readings.',
'Room_description_context_FSL.png':'Show a simple room with one table, a chair, a book on the table, a bag beside the chair, a window and a door. Make each object easy to locate and distinguish. Use an eye-level three-quarter view with clear spatial relationships. No text or signing.',
'Shop_transaction_context_FSL.png':'Show a fictional small shop counter with a shopper, a shopkeeper, three ordinary grocery items and blank price-card areas. Ordinary item handling only. No real currency details, payment-card information or text; exact prices and quantities for an exercise will be supplied and checked separately.',
'Appointment_calendar_context_FSL.png':'Create a generic blank monthly-calendar background with one appointment cell outlined and a small neutral clock motif beside it. No names, dates, times or medical information. The app must add the intended appointment details accurately.',
'Event_sequence_context_FSL.png':'Create four separated panels of the same fictional adult preparing a study session: placing a bag on a chair, taking out a book, reading at the desk, and packing the book away. Keep the setting and character consistent. No text or numbers; first/next/last labels are added later.',
'Invitation_context_FSL.png':'Create a welcoming fictional community gathering invitation background with a simple illustration of a small venue and chairs, plus generous blank areas for occasion, time and place to be added later. No generated text or dates.',
'Choice_comparison_context_FSL.png':'Show two equally prominent options side by side: a plain backpack and a backpack with extra pockets. Both must be fully visible, in similar color and at the same scale, with the practical difference clear. Leave blank space for educator-authored preference prompts; no predetermined correct choice.',
'Learning_plan_context_FSL.png':'Create a simple blank weekly practice planner illustration with seven clearly separated day spaces, a book motif and a video-play motif. No generated text, dates, goals or scores. The app will add the actual practice schedule and accessible labels.'
}
held={'Story_sequence_context_FSL.png':'Wait for the educator-approved signed story and scene order. Do not invent a story image sequence that might mismatch the video.',
      'Communication_access_context_FSL.png':'Wait for the educator\'s specific communication-support scenario and intended access arrangement. Do not imply hearing aids, lip-reading or any single support method solves every person\'s access needs.'}
lines=['# Kamayo — Gemini context-image prompt pack','',
'Prepared 2 December 2026 from `docs/FSL_IMAGES_NEEDED.md`. These are newly adapted copy/paste prompts for the saved picture requests, not a recovered transcript of earlier Gemini prompts. Original example prompts remain in `IMAGE_GENERATION_PROMPTS.md`.','',
'## Scope and use','',
'The 40-new-video assignment is unchanged. This larger context-image list is optional backlog, not a new submission requirement. The 12 START HERE entries are a suggested compact starting set; one family scene can support several relationship entries. Water already has example artwork, so regeneration is optional.','',
'Generate one image per request, save it under the indicated filename, and check it before use. Gemini may return a download under another name; rename it yourself. The filename suffix FSL does not mean the generated image demonstrates a sign. Actual signing reference images must be extracted from reviewed human recordings.','',
'These are draft meaning cues. Object-identification pictures can support dictionary cards; relationship labels, ambiguous situations and assessment questions need lesson context. Add text, calendar details, maps and accurate diagram labels in the app rather than depending on generated lettering. More complex curriculum images remain optional.','',
'Suggested collection folder: `Materials/Gemini Context Images/`. No app integration or image generation was performed when preparing this pack.','',
'## START HERE — suggested 12-picture set','']
lines += [f'- `{name}`' for name,_ in items if name in priority]
lines += ['','## Copy/paste prompts','']
for name,description in items:
    lines += [f'### {name}'+(' — START HERE' if name in priority else ''),'',f'Existing plan: {description}','']
    if name in held:
        lines += ['**HOLD — needs the lesson brief first.** '+held[name],''];continue
    subject=specific.get(name,description+' Depict only the ordinary object, place or activity described; remove any instructional signing, labels or claims of a live Kamayo interface. Do not depict real learners or private records.')
    lines += ['```text',base+'Subject: '+subject+' Intended filename: '+name,'```','']
lines += ['## Earlier examples','',
'- `docs/examples/Water_context_FSL.png`: existing water artwork.','- `docs/examples/Kamayo_reference_image_example.png`: concept mockup explaining image use; not a live screenshot or required app asset.','- `docs/examples/IMAGE_GENERATION_PROMPTS.md`: the two original saved prompts.','']
out=Path(__file__).with_name('KAMAYO_GEMINI_CONTEXT_IMAGE_PROMPTS.md')
assert len(priority)==12 and priority <= {n for n,_ in items}
assert len({n for n,_ in items})==len(items)
ready=[(n,d) for n,d in items if n not in held]
# Put the earlier compact set first without making it a separate generation task.
ready=[entry for entry in ready if entry[0] in priority]+[entry for entry in ready if entry[0] not in priority]
batches=[ready[i:i+20] for i in range(0,len(ready),20)]
assert [len(batch) for batch in batches]==[20,20,4]
common='''You are creating a consistent set of context illustrations for Kamayo, a Filipino Sign Language learning app.

WORKFLOW — IMPORTANT:
1. This message contains the full brief and ordered list for this batch. Keep these instructions and the complete queue for the rest of this chat.
2. Generate ONLY image 1 now. Produce one finished image, not a contact sheet of different requested files. A deliberately multi-panel item is still one requested image.
3. After each image, state its exact intended filename and progress, for example "Completed 1/20: Student_context_FSL.png. Say Proceed for image 2: Teacher_context_FSL.png."
4. STOP and wait. Whenever I say "Proceed", "Next", or "Proceed to the next image", generate exactly the next uncompleted item using this same brief. Do not ask me to paste its prompt again.
5. If I request a correction, revise the current image and keep the queue on that item until I say Proceed. Do not skip items or generate extra versions without being asked.
6. If I say "Skip Water" or "Use the existing water image", mark Water_context_FSL.png as reused and continue with the next pending item. Do not regenerate it.
7. After the final image in this batch, stop and state that the batch is complete. Do not invent another image. I will begin the next batch with its own starter message.
8. If you lose the queue or cannot generate the image, tell me which item you reached rather than guessing what comes next. If a temporary generation limit occurs, preserve that position and wait for me to resume.

THEME / SHARED VISUAL STYLE:
'''+base+'''

CONTENT AND OUTPUT:
- Generate only ordinary objects, places, relationships and everyday actions; never invent an FSL signing demonstration or alphabet handshape.
- Use the same art style, lighting, palette and character design across this batch. Keep recurring characters consistent where the description requires it.
- No real learner photos, private records, branding or copied characters. No generated text, dates, prices or labels: these will be added accurately in Kamayo.
- Do not add decorative typography, a filename printed on the image, UI mockups or approval badges.
- The intended filename is provided for saving. If the download has a different automatic filename, tell me which filename to rename it to. Do not claim to have saved anything on my computer.
- Each image is a draft meaning cue for educator review, not proof of sign accuracy or an automatically correct assessment answer.
'''
header=['# Kamayo — Gemini image batches','',
'## Count','',
'The saved context-image plan has **46 image files**. **44 have draft generation prompts** below; **2 await lesson details** and are not in the generation queue. The 44 include the existing water example, so **43 new images** remain if that artwork is reused. A multi-panel picture counts as one image file.','',
'The earlier 12-picture list was only a suggested starting set. This document now includes all ready context-picture requests in **three batches: 20 + 20 + 4**. These are the larger optional curriculum backlog, not a claim that all 46 are needed for the compact submission. The 40 new video assignments are unchanged.','',
'## How to use','',
'Copy the entire starter message for Batch 1 into one Gemini chat. It includes the theme, instructions and all 20 queued descriptions. Gemini should create only the first image, then wait. Reply **Proceed** to get the next image; no repeated prompt copying is needed. Start a fresh chat with the complete Batch 2 or Batch 3 starter when the previous batch is complete.','',
'Save downloads in `C:/Users/joshu/Documents/GitHub/Apps/Kamayo/Materials/Gemini Context Images/` under the listed filenames. If you reuse Water, tell Gemini **Use the existing water image** when it reaches that entry. This leaves 19 newly generated files in Batch 1, 20 in Batch 2 and 4 in Batch 3.','',
'These prompts have been prepared locally; Gemini generation and its queue-following behavior have not been tested here. If it forgets its place, provide the last completed filename and the next item from the list.','']
alltext=list(header)
manifest=[]
for bidx,batch in enumerate(batches,1):
    message=f'KAMAYO — BATCH {bidx} OF {len(batches)} — {len(batch)} IMAGE FILES\n\n'+common
    message+=f'\nORDERED QUEUE — BATCH {bidx}:\n'
    for idx,(name,description) in enumerate(batch,1):
        subject=specific.get(name,description+' Depict only the ordinary object, place or activity described; do not add signing poses or instructional gestures. Any labels mentioned in the original plan must be added later in the app, not generated in the artwork.')
        note=' Existing artwork is available; reuse if I request it.' if name=='Water_context_FSL.png' else ''
        message+=f'\nIMAGE {idx}/{len(batch)} — {name}{note}\n{subject}\n'
        manifest.append({'batch':bidx,'position':idx,'filename':name,'existing_example':name=='Water_context_FSL.png'})
    message+='\nBEGIN NOW: Generate only IMAGE 1 from this batch, give its intended filename, then wait for me to say Proceed.\n'
    stem=Path(__file__).with_name(f'KAMAYO_GEMINI_BATCH_{bidx:02d}_STARTER')
    stem.with_suffix('.txt').write_text(message,encoding='utf-8')
    stem.with_suffix('.md').write_text(f'# Gemini Batch {bidx} — {len(batch)} images\n\nCopy the entire message below once. Then reply **Proceed** after each image.\n\n```text\n{message}```\n',encoding='utf-8')
    alltext += [f'## Batch {bidx} — {len(batch)} images','',f'Plain-text starter: `KAMAYO_GEMINI_BATCH_{bidx:02d}_STARTER.txt`. Copy the whole block below once.','','```text',message.rstrip(),'```','']
alltext += ['## Two images not queued yet','']+[f'- `{n}` — {reason}' for n,reason in held.items()]
alltext += ['','## Original examples','',
'- `Water_context_FSL.png` already exists alongside this document. Regeneration is optional if the new illustration style is preferred.','- `IMAGE_GENERATION_PROMPTS.md` preserves the earlier water-image and concept-mockup prompts.','- `Kamayo_reference_image_example.png` explains image use; it is not an additional required generation or a live app screenshot.','',
'Actual signing reference stills are a separate category, extracted from reviewed human videos. They are not part of these 46 AI context-image requests.','']
out.write_text('\n'.join(alltext),encoding='utf-8')
out.with_suffix('.txt').write_text('\n'.join(alltext),encoding='utf-8')
import json
out.with_name('KAMAYO_GEMINI_BATCH_MANIFEST.json').write_text(json.dumps({'planned_context_images':len(items),'ready_prompts':len(ready),'new_if_water_reused':len(ready)-1,'batch_sizes':[len(b) for b in batches],'queue':manifest,'pending_lesson_brief':held},indent=2),encoding='utf-8')
assert len(manifest)==len({x['filename'] for x in manifest})==44
assert not ({x['filename'] for x in manifest}&set(held))
print('46 planned files; 44 ready prompts; 43 new if water reused; 2 pending briefs. Batch sizes: 20, 20, 4. Starter TXT/MD files and main pack updated.')
