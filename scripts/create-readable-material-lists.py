"""Create readable production requests without modifying the source CSV or review data."""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
with (DOCS / 'FSL_MATERIALS_SHOT_LIST.csv').open(encoding='utf-8-sig', newline='') as file:
    rows = list(csv.DictReader(file))

def slug(text):
    ascii_text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()
    return re.sub(r'[^A-Za-z0-9]+', '_', ascii_text).strip('_').capitalize()

def video_name(row):
    prompt = row['English concept or scene prompt']
    kind = row['Material type']
    if kind == 'Concept demonstration':
        suffix = 'example' if any(word in prompt for word in ['examples', 'markers', 'reference', 'review', 'strategies', 'experiences', 'descriptions', 'questions', 'perspective', 'narrative', 'feedback', 'learning goals']) else 'sign'
        return f'{slug(prompt)}_{suffix}_FSL.mp4'
    prefix = f"S{int(row['Stage']):02d}_{slug(row['Unit'])}"
    if kind == 'Context clip':
        return f"{prefix}_{slug(prompt.split(':', 1)[0])}_conversation_FSL.mp4"
    suffix = 'stage_assessment' if kind == 'Stage assessment clip' else 'checkpoint'
    return f'{prefix}_{suffix}_FSL.mp4'

names = [video_name(row) for row in rows]
assert len(set(name.lower() for name in names)) == len(rows), 'Filename collision in readable video requests'
assert len(rows) == 427, 'Source checklist changed; check the counts and update the introductory summary'
counts = Counter(row['Material type'] for row in rows)
reference_data = json.loads((DOCS / 'FSL_VIDEO_REFERENCES.json').read_text(encoding='utf-8'))
reference_count = 0
reference_types = Counter()
coverage = []

def reference_for(row):
    prompt = row['English concept or scene prompt']
    kind = row['Material type']
    if kind in ['Stage assessment clip', 'Checkpoint clip']:
        return [reference_data['sources'][reference_data['assessmentModelReference']], reference_data['sources'][reference_data['assessmentReference']]]
    if kind == 'Context clip':
        keys = [reference_data['unitReferences'][row['Unit']], reference_data['conversationModelReference']]
        return [reference_data['sources'][key] for key in dict.fromkeys(keys)]
    key = reference_data['conceptReferences'].get(prompt.lower())
    if not key:
        for prefix, candidate in reference_data['prefixReferences'].items():
            if prompt.lower().startswith(prefix):
                key = candidate
                break
    key = key or reference_data['unitReferences'][row['Unit']]
    return [reference_data['sources'][key]]

def reference_link(source):
    kind = source['referenceType']
    if kind == 'authoring-guide':
        label = 'Authoring guide (not a sign demonstration)'
    elif kind == 'assessment-design':
        label = 'Assessment design guide'
    elif kind == 'practice-model':
        label = 'Practice-format model'
    elif kind == 'discourse-model':
        label = 'Signed-story model'
    elif 'youtube.com/watch' in source['url']:
        label = 'YouTube topic reference'
    else:
        label = 'Topic lesson / guide'
    return f'{label}: [{source["title"]}]({source["url"]})'

video = [
    '# Videos needed for Kamayo', '',
    'Each line gives the filename, what to record, and a reference to guide the recording.', '',
    'References are labeled as YouTube topics, university video lessons, practice/story models, or authoring/assessment guides. **A topic/model guide is not proof that the exact requested sign appears in it.** A fluent FSL reviewer must check the target expression and segment; authoring guides explicitly do not demonstrate signs. Some useful video lessons are hosted outside YouTube. Confirm the numbers video’s range and note the mirrored self-introduction source before filming. Reference links do not grant permission to reuse footage.', '',
    'There are 427 planning entries. One recording can cover several entries. Existing clips are marked “already supplied; review needed”. Filenames and English labels are prompts for the educator, not word-for-word signing rules.', '',
    'For recording requirements and permissions, see [the materials guide](FSL_MATERIALS_NEEDED.md). Source details: [reference notes](FSL_VIDEO_REFERENCE_NOTES.md).', '',
]
previous = None
for row, name in zip(rows, names):
    group = (row['Stage'], row['Unit'])
    if group != previous:
        video += [f"## Stage {group[0]} — {group[1]}", '']
        previous = group
    prompt = row['English concept or scene prompt']
    kind = row['Material type']
    if kind == 'Concept demonstration':
        label = prompt[:1].upper() + prompt[1:]
        description = f'Demonstrate the {label} sign.' if '_sign_' in name else f'Demonstrate {prompt} in a short FSL example.'
    elif kind == 'Context clip':
        lesson, scene = prompt.split(':', 1)
        description = f'Record a short FSL conversation about {lesson.lower()}.'
    elif kind == 'Stage assessment clip':
        description = f'Record a new FSL clip for the Stage {row["Stage"]} assessment.'
    else:
        description = f'Record a new FSL clip to check {row["Unit"].lower()}.'
    references = reference_for(row)
    assert references, f'No reference for {name}'
    reference_count += 1
    reference_types[references[0]['referenceType']] += 1
    reference_text = '; '.join(reference_link(ref) for ref in references) + '.'
    if kind in ['Stage assessment clip', 'Checkpoint clip']:
        reference_text += ' Prepare a new take and educator-reviewed questions.'
    supplied = row['Supplied candidate files']
    status = ' (Already supplied; review needed.)' if supplied else ''
    video += [f'- "{name}" - {description} {reference_text}{status}', '']
    coverage.append([row['Request ID'], name, row['Stage'], row['Unit'], kind, references[0]['referenceType'], references[0]['url'], ' | '.join(ref['url'] for ref in references[1:]), 'Exact sign/segment not verified; use the labeled guide with an FSL educator.'])
submission_active = (DOCS / 'FSL_SUBMISSION_40.json').exists()
video_path = DOCS / 'archive/FSL_VIDEOS_NEEDED_FULL_427.md' if submission_active else DOCS / 'FSL_VIDEOS_NEEDED.md'
video_path.parent.mkdir(parents=True, exist_ok=True)
video_text = '\n'.join(video)
if submission_active:
    video_text = video_text.replace('](FSL_MATERIALS_NEEDED.md)', '](../FSL_MATERIALS_NEEDED.md)').replace('](FSL_VIDEO_REFERENCE_NOTES.md)', '](../FSL_VIDEO_REFERENCE_NOTES.md)')
    video_text = video_text.replace('# Videos needed for Kamayo', '# Historical 427-entry backlog - not the current submission requirement\n\nCurrent scope: [40-video submission list](../FSL_VIDEOS_NEEDED.md).', 1)
video_path.write_text(video_text, encoding='utf-8')
assert reference_count == len(rows)
with (DOCS / 'FSL_REFERENCE_COVERAGE.csv').open('w',encoding='utf-8-sig',newline='') as file:
    writer = csv.writer(file)
    writer.writerow(['Request ID', 'Proposed filename', 'Stage', 'Unit', 'Request type', 'Primary reference type', 'Primary reference URL', 'Additional reference URLs', 'Verification boundary'])
    writer.writerows(coverage)
notes = ['# FSL reference notes', '', f'Checked {reference_data["checkedOn"]}. {reference_data["reviewBoundary"]}', '', f'All {reference_count} entries have at least one reference. Primary-reference counts: '+', '.join(f'{key}: {value}' for key,value in sorted(reference_types.items()))+'.', '', '## What the labels mean', '', '- **Topic video / lesson:** a publisher-described relevant subject. Individual terms, forms and timestamps still need confirmation.', '- **Practice / signed-story model:** demonstrates an activity or discourse format. It does not provide the exact script or answer key for the proposed Kamayo scenario.', '- **Authoring / assessment guide:** helps an educator design the material. It is not a video showing the requested sign. These entries still require an educator to supply the actual demonstration.', '', 'Audit: [one coverage row per request](FSL_REFERENCE_COVERAGE.csv). Neither a link count nor an official publisher means every proposed expression has been validated.', '']
if submission_active:
    notes[2:2] = ['These notes and the 427-row audit describe the historical backlog. Current requirement: [40-video submission plan](FSL_VIDEOS_NEEDED.md).', '']
for source in reference_data['sources'].values():
    notes += [f'## {source["title"]}', '', f'[{source["publisher"]}]({source["url"]})', '', source['evidence'], '']
    if source.get('sourcePage'):
        notes += [f'[Publisher resource page]({source["sourcePage"]})', '']
(DOCS / 'FSL_VIDEO_REFERENCE_NOTES.md').write_text('\n'.join(notes), encoding='utf-8')
if '--videos-only' in sys.argv:
    print(f'Updated {len(rows)} entries in {video_path}; all {reference_count} have labeled guide links. Image list and active submission list preserved when applicable.')
    raise SystemExit(0)

context_images = [
('Student_context_FSL.png', 'A student studying at a desk, without making a sign. Introduces the meaning “student” in Stage 2.'),
('Teacher_context_FSL.png', 'A teacher in a classroom, without making a sign. Used with the teacher entry in Stage 2.'),
('Classmate_context_FSL.png', 'Two fictional classmates in a shared classroom. Supports the classmate entry.'),
('Friend_context_FSL.png', 'Friends spending time together. Supports the friend entry.'),
('Family_tree_context_FSL.png', 'A simple fictional family tree with labeled relationships; no real learner names or photos. Supports Meet the family.'),
('Family_relationships_context_FSL.png', 'A family/caregiver scene with clearly explained relationships. The educator selects inclusive labels.'),
('Water_context_FSL.png', 'One clear glass of drinking water. Shows what “water” means; the matching video teaches the FSL expression.'),
('Food_context_FSL.png', 'An ordinary meal, used as a meaning cue for food.'),
('Rice_context_FSL.png', 'A bowl of cooked rice, used as a meaning cue for rice.'),
('Eat_context_FSL.png', 'A person eating a meal, without signing. Supports the action meaning “eat”.'),
('Drink_context_FSL.png', 'A person drinking water, without signing. Supports the action meaning “drink”.'),
('Book_context_FSL.png', 'A clearly visible book, used with the book entry.'),
('Pen_context_FSL.png', 'A clearly visible writing pen, used with the pen entry.'),
('Bag_context_FSL.png', 'A school or everyday bag, used with the bag entry.'),
('Phone_context_FSL.png', 'A mobile phone without private screen content, used with the phone entry.'),
('Money_context_FSL.png', 'A generic payment or money scene, without personal financial information.'),
('Home_context_FSL.png', 'A home exterior/interior scene used with home/live examples.'),
('School_context_FSL.png', 'A school/classroom scene without identifiable learners or school records.'),
('Work_context_FSL.png', 'A generic workplace scene without personal records.'),
('Question_scene_context_FSL.png', 'A simple visual scene showing people, objects, place and time so an educator can ask who/what/where/when questions.'),
('Daily_routine_sequence_context_FSL.png', 'A sequence of waking, washing, eating, studying/working and sleeping. Supports routine comprehension.'),
('Week_calendar_context_FSL.png', 'A clearly labeled Monday–Sunday calendar. Supports days of the week and scheduling.'),
('Today_yesterday_tomorrow_context_FSL.png', 'Three adjacent calendar days labeled yesterday, today and tomorrow. A meaning cue, not a signed time-line diagram.'),
('Clock_time_context_FSL.png', 'Simple clock examples chosen for the educator’s time lesson.'),
('Community_map_context_FSL.png', 'A simple fictional map containing home, school, market, hospital and toilet with clear routes. Supports directions.'),
('Market_context_FSL.png', 'A generic market scene, used for places and practical exchanges.'),
('Hospital_context_FSL.png', 'A generic hospital or clinic exterior, without patients or medical records.'),
('Toilet_location_context_FSL.png', 'A clear restroom location/sign in a fictional public space.'),
('Needs_scenarios_context_FSL.png', 'Separate everyday scenarios for hungry, thirsty, tired and asking for help. Describe each scene in text.'),
('Colors_context_FSL.png', 'Labeled swatches for the proposed color vocabulary. The educator confirms labels and accessible descriptions.'),
('Size_shape_comparison_context_FSL.png', 'Clearly different object sizes and shapes, supporting comparison examples.'),
('Same_different_context_FSL.png', 'Object pairs showing same and different. Used as a meaning/comprehension prompt.'),
('Feelings_context_FSL.png', 'Contextual scenes for happy, sad and worried. Ordinary expressions are not presented as FSL facial grammar.'),
('Room_description_context_FSL.png', 'A simple room with distinguishable objects and positions, supporting a signed description task.'),
('Shop_transaction_context_FSL.png', 'A fictional shop counter with items, quantities and prices for a transaction lesson.'),
('Transport_route_context_FSL.png', 'A simple journey/destination scene supporting a transport exchange.'),
('Appointment_calendar_context_FSL.png', 'A fictional appointment date/time with no real patient/customer details.'),
('Event_sequence_context_FSL.png', 'A short ordered activity sequence for first/next/last and before/after meanings.'),
('Invitation_context_FSL.png', 'A simple fictional invitation showing the occasion, time and place.'),
('Birthday_context_FSL.png', 'A generic birthday scene used alongside the supplied celebration candidate.'),
('Community_event_context_FSL.png', 'A fictional community event scene for participation and access requests.'),
('Choice_comparison_context_FSL.png', 'Two clear options with useful differences, supporting preferences and reasons.'),
('Story_sequence_context_FSL.png', 'An educator-approved sequence of 4–6 story scenes matching the signed narrative. Not a generated signing sequence.'),
('Workplace_request_context_FSL.png', 'A fictional workplace interaction setting, supporting a request or schedule change.'),
('Communication_access_context_FSL.png', 'A clear scenario for requesting communication support, authored with the educator.'),
('Learning_plan_context_FSL.png', 'Simple visual practice goals and a weekly plan, used in the final learning-plan exchange.'),
]
images = [
    '# Images needed for Kamayo', '',
    'Images have three different jobs. They do not all need a separate photo shoot.', '',
    '## A. Pictures that explain meaning or context', '',
    'These show a real object, relationship, place or situation. They are not pictures of how to sign. The following proposed files follow the existing course plan; Kamayo can create simple maps/cards in code or use suitable licensed illustrations.', '',
]
for name, description in context_images:
    images += [f'- `{name}`: {description}', '']
images += [
    '## B. Reference images extracted from reviewed signing videos', '',
    'These are real frames of the contributor performing the reviewed sign. They can be extracted by us after permission and review; you usually do not need to supply separate images. A reviewer selects the appropriate frame and confirms it is clear. A single still cannot teach the complete movement.', '',
    'For example: `Student_sign_reference_FSL.jpg`: a reviewer-selected still extracted from `Student_sign_FSL.mp4`. Shown beside/below the reviewed video as a reference. It is different from `Student_context_FSL.png`, which is an ordinary picture of a student.', '',
    'The complete per-concept reference list follows. These are proposed derived filenames, not files you must photograph separately.', '',
]
for row, video_filename in zip(rows, names):
    if row['Material type'] != 'Concept demonstration':
        continue
    name = video_filename.replace('_FSL.mp4', '_reference_FSL.jpg')
    prompt = row['English concept or scene prompt']
    images += [f'- `{name}`: A reviewer-selected still from `{video_filename}` for the “{prompt}” entry. Derive from the approved clip; use as a reference or preview, with an image description.', '']
images += [
    '## C. Optional start/key/end reference sequences', '',
    'Only request these when the educator says a sequence is useful. Do not create three separate images for every entry automatically, or invent movement arrows from a filename.', '',
    '- `Student_sign_sequence_FSL.png`: if useful, a single sheet of reviewer-selected start/key/end frames from `Student_sign_FSL.mp4`, clearly labeled and accompanied by a description. Never use it as a substitute for the full video.',
    '- `Fingerspelling_A_Z_reference_FSL.png`: an alphabet sheet assembled from approved frames with educator-reviewed letter labels. Each moving letter still needs a playable video.',
    '- `Numbers_0_20_reference_FSL.png`: a reviewed number-reference sheet assembled from approved clips; it supplements the number videos.', '',
    '## How images are presented, used and viewed', '',
    '1. **Dictionary meaning support:** a learner opens an entry such as Water. A contextual image identifies the meaning; the reviewed video shows the actual FSL expression.',
    '2. **Reference image view:** the current contributed-media preview has Video and Reference image tabs. The image tab displays one extracted source frame with explanatory text. It remains unreviewed preview content until approved.',
    '3. **Published-entry support:** the current dictionary renderer supports reviewed image assets, descriptions and captions alongside reviewed video assets. A unified tabbed water entry shown in the example is a design proposal, not an already published entry.',
    '4. **Planned lessons:** context pictures can establish who, what or where before an educator-reviewed clip. This lesson integration is proposed; the current sign levels are still unpublished.',
    '5. **Planned picture-choice checks:** after an unseen signed clip, the learner could choose a matching object/scene. Only educator-authored questions and answer keys should count as a comprehension check. Do not show an answer-revealing picture before the question.', '',
    'Examples: [standalone water context image](examples/Water_context_FSL.png) and [image-use mockup](examples/Kamayo_reference_image_example.png). These were created with the built-in image-generation tool and saved in `docs/examples/`. The mockup illustrates the intended interaction; it does not show a live Kamayo screen or teach a sign. The generation prompts are recorded in [IMAGE_GENERATION_PROMPTS.md](examples/IMAGE_GENERATION_PROMPTS.md).', '',
    '## Supply notes', '',
    '- Give source/creator credit and permission for supplied photos/illustrations and derived video frames.',
    '- Supply a short image description. Do not depend only on color to distinguish options.',
    '- Avoid real learner photos, names, school records and private information. Fictional scenes are enough.',
    '- Do not commission AI-generated handshapes or signing poses. Context images such as a glass of water can be generated; actual sign references must come from reviewed human demonstrations.',
]
(DOCS / 'FSL_IMAGES_NEEDED.md').write_text('\n'.join(images), encoding='utf-8')
print(f'Wrote {len(rows)} video requests and {len(context_images)} context-image requests, plus {counts["Concept demonstration"]} derived reference-image suggestions.')
