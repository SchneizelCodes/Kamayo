"""Index supplied context artwork without renaming or altering source images."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
aliases={'amily_relationships_context_FS':'Family_relationships','Week_calendar_context_FS':'Week_calendar'}
concepts={
'Student':'student|study',
'Teacher':'teacher|school|classmate|workplace exchange',
'Classmate':'classmate|student|school',
'Friend':'friend|hello|hi|greetings|nice to meet you|how are you|I am fine|welcome|self introduction review',
'Family_tree':'family|mother|father|parent|caregiver|sibling|brother|sister|grandmother|grandfather|child|partner',
'Family_relationships':'family|mother|father|parent|caregiver|sibling|brother|sister|grandmother|grandfather|child|partner|people and places',
'Food':'food|eat|hungry|eat breakfast', 'Water':'water|drink|thirsty', 'Rice':'rice|food|eat',
'Eat':'eat|food|eat breakfast', 'Drink':'drink|water|thirsty', 'Book':'book|study', 'Pen':'pen|study',
'Bag':'bag|school', 'Phone':'phone|communication preferences', 'Money':'money|pay|price|money amounts|change|buy|sell',
'Home':'home|live|here|there|near|far', 'School':'school|classmate|where', 'Work':'work|go to work',
'Daily_routine_sequence':'wake up|sleep|wash|eat breakfast|study|go to work',
'Week_calendar':'days of the week|today|yesterday|tomorrow|time',
'Today_yesterday_tomorrow':'today|yesterday|tomorrow|time markers',
'Clock_time':'time|appointment|wait',
'Community_map':'left|right|straight|near|far|here|there|where|school|hospital|market|home|toilet',
'Market':'market|buy|sell', 'Hospital':'hospital|hurt|emergency', 'Toilet_location':'toilet|where',
'Needs_scenarios':'hungry|thirsty|tired|help|need|want',
'Colors':'colors', 'Size_shape_comparison':'size|shape|big|small|compare', 'Same_different':'same|different',
'Feelings':'happy|sad|worried|past experiences', 'Room_description':'location descriptions|depicting examples|people and places|perspective shifts|role shift examples|narrative reference',
'Shop_transaction':'buy|sell|price|pay|change|numbers 0–20|numbers 21–100|money amounts',
'Transport_route':'transport|destination|left|right|straight', 'Appointment_calendar':'appointment|time|wait',
'Event_sequence':'first|next|last|before|after|sequence|past experiences|time markers',
'Invitation':'invite|join|can|cannot|busy|free|agree|disagree', 'Birthday':'happy birthday|congratulations',
'Community_event':'community event|meeting|join|happy mothers day|happy fathers day',
'Choice_comparison':'think|opinion|prefer|because|reason|agree|disagree|compare|choice|explain',
'Workplace_request':'workplace exchange|request|clarify|explain|topic references',
'Learning_plan':'learning goals|feedback|self introduction review|clarification strategies|narrative review|new signer comprehension',
}
alts={
'Family_tree':'An illustrated family tree with portraits across three generations; relationship labels are supplied by the lesson.',
'Family_relationships':'A fictional multigenerational family sharing a meal around a table.',
'Needs_scenarios':'Four everyday scenes showing a meal, a person resting after activity, tiredness while studying, and someone receiving help.',
'Community_map':'An illustrated neighborhood with homes, school, market, clinic and restroom connected by paths.',
'Money':'A shopper paying cash at a small shop counter.',
'Week_calendar':'An unlabelled weekly calendar with seven columns.',
'Today_yesterday_tomorrow':'Three adjacent blank calendar cards, with the middle card marked.',
'Clock_time':'An analog clock illustrating the idea of time; exact-time exercises require checked labels.',
'Colors':'Eight distinct color swatches on a cream background.',
'Learning_plan':'A weekly practice-planner illustration with a book and video motif.',
}
descriptions=dict(re.findall(r'^- `([^`]+)`: (.+)$',(root/'docs/FSL_IMAGES_NEEDED.md').read_text(encoding='utf-8').split('## B.')[0],re.M))
rows=[]
for file in sorted((root/'Materials/Image Materials').glob('*.jpeg')):
    key=aliases.get(file.stem,file.stem.removesuffix('_context_FSL'))
    if key not in concepts:raise ValueError(f'Unmapped artwork: {file.name}')
    title=key.replace('_',' ').capitalize()
    rows.append({'id':key.replace('_','-').lower(),'title':title,'filename':file.name,'concepts':concepts[key].split('|'),
                 'alt':alts.get(key,descriptions.get(f'{key}_context_FSL.png',f'An illustration of {title.lower()}.').split(' Used ')[0].split(' Supports ')[0]),
                 'kind':'context','source':'Supplied Gemini-generated context artwork'})
assert len(rows)==len({r['id'] for r in rows})==43
(root/'src/contextImageManifest.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
print(f'Indexed {len(rows)} supplied context images; source filenames preserved.')
