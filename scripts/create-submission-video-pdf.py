"""Build the current 40-video assignment list and its simple, linked PDF."""
import json
from collections import Counter
from html import escape
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether, PageBreak

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT/'docs'
data = json.loads((DOCS/'FSL_SUBMISSION_40.json').read_text(encoding='utf-8'))
if data.get('scope', '').startswith('40 NEW'):
    import runpy
    runpy.run_path(str(ROOT/'scripts/create-new-recording-pdfs.py'), run_name='__main__')
    raise SystemExit(0)
sources = json.loads((DOCS/'FSL_VIDEO_REFERENCES.json').read_text(encoding='utf-8'))['sources']
out = ROOT/'output/pdf'
out.mkdir(parents=True,exist_ok=True)
target = out/'Kamayo_40_Videos_Marcus_Pedro_and_Joseph_Manlapaz.pdf'
entries = data['entries']
assert len(entries)==40 and Counter(e['owner'] for e in entries)=={owner:20 for owner in data['owners']}

ink, teal, gray = colors.HexColor('#203630'), colors.HexColor('#176B59'), colors.HexColor('#52615B')
styles = {
 'title': ParagraphStyle('title',fontName='Helvetica-Bold',fontSize=17,leading=21,textColor=ink,spaceAfter=6),
 'owner': ParagraphStyle('owner',fontName='Helvetica-Bold',fontSize=14,leading=18,textColor=teal,spaceAfter=5),
 'intro': ParagraphStyle('intro',fontName='Helvetica',fontSize=9.3,leading=12.2,textColor=gray,spaceAfter=7),
 'stage': ParagraphStyle('stage',fontName='Helvetica-Bold',fontSize=10.5,leading=14,textColor=teal,spaceBefore=9,spaceAfter=6),
 'file': ParagraphStyle('file',fontName='Helvetica-Bold',fontSize=9.4,leading=12,textColor=ink,spaceAfter=2),
 'body': ParagraphStyle('body',fontName='Helvetica',fontSize=9.4,leading=12,textColor=ink),
 'ref': ParagraphStyle('ref',fontName='Helvetica',fontSize=8.7,leading=11,textColor=teal),
}
def p(text,style): return Paragraph(text,styles[style])
def ascii_text(text):
    return text.replace('—','-').replace('–','-').replace('’',"'")
def source_label(source):
    if source.get('referenceType')=='practice-model': return 'Practice model'
    return 'Topic reference'

story=[]
markdown=['# Kamayo videos needed - 40-video submission plan','',
 'Current requirement: **40 videos total, 20 assigned to each contributor**. This replaces the earlier 427-entry recording request for the college submission. The same clips support lessons and the dictionary; no separate dictionary recording set is needed.','',
 '**17 clips are already supplied; 23 are new recordings.** For supplied clips, review and prepare a usable copy before considering a re-recording. Assignment identifies who prepares the item, not who originally performed or owns it.','',
 'The five sections below are a compact submission sequence, not a claim that the full 100-level course or advanced FSL curriculum is complete. Reference links guide topics or activity formats; a fluent FSL reviewer must confirm the target expressions.','',
 '[Download the simple PDF](../output/pdf/Kamayo_40_Videos_Marcus_Pedro_and_Joseph_Manlapaz.pdf)','',
 'Historical planning only: [full 427-entry backlog](archive/FSL_VIDEOS_NEEDED_FULL_427.md).','']
number=0
for owner_index,owner in enumerate(data['owners']):
    own=[e for e in entries if e['owner']==owner]
    existing=sum(bool(e['existingFile']) for e in own)
    markdown += [f'## {owner} - 20 videos','',f'{existing} supplied clips to prepare; {20-existing} new recordings.','']
    for part,stage_numbers in enumerate([[1,2,3],[4,5]]):
        if story: story.append(PageBreak())
        story.append(p('KAMAYO | VIDEOS NEEDED','title'))
        story.append(p(f'{escape(owner)} - 20 assignments','owner'))
        story.append(p(f'Part {part+1} of 2 | {existing} supplied clips + {20-existing} new recordings overall','intro'))
        if owner_index==0 and part==0:
            story.append(p('College submission scope: 40 videos total. Reuse the same clips in the lessons and dictionary. Existing footage: 17 clips; new recordings: 23.','intro'))
        for stage in stage_numbers:
            stage_title=f'Stage {stage}: {data["stages"][stage-1]}'
            story.append(p(escape(stage_title),'stage'))
            markdown += [f'### {stage_title}','']
            for item in [e for e in own if e['stage']==stage]:
                number+=1
                ref=sources[item['reference']]
                title=ascii_text(ref['title'])
                status=f'Already supplied: {item["existingFile"]}.' if item['existingFile'] else 'New recording.'
                description=escape(item['description']+' '+status)
                link=f'<link href="{escape(ref["url"],quote=True)}" color="#176B59"><u>{escape(title)}</u></link>'
                story.append(KeepTogether([
                    p(f'{number:02d}. {escape(item["filename"])}','file'),
                    p(description,'body'),
                    p(source_label(ref)+': '+link,'ref'),
                    Spacer(1,6),
                ]))
                markdown += [f'- "{item["filename"]}" - {item["description"]} {status} {source_label(ref)}: [{ref["title"]}]({ref["url"]}).','']
        if part==1:
            story.append(Spacer(1,10))
            story.append(p('Recording checklist','stage'))
            story.append(p('Use natural speed and clear lighting. Show the face, hands and full signing space. Keep short signs about 3-8 seconds and conversations about 15-30 seconds where natural. Use fictional names.','intro'))
            story.append(p('Review supplied clips first. References are topic or practice guides, not verified exact-sign instructions or permission to copy footage. Keep permissions and FSL review references. The self-introduction source is described as mirrored; check orientation with the reviewer.','intro'))

def footer(canvas,doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor('#D9E1DD'))
    canvas.line(18*mm,15*mm,A4[0]-18*mm,15*mm)
    canvas.setFont('Helvetica',8)
    canvas.setFillColor(gray)
    canvas.drawString(18*mm,10*mm,'40-video college project plan | Prepared 1 December 2026')
    canvas.drawRightString(A4[0]-18*mm,10*mm,f'Page {doc.page}')
    canvas.restoreState()

SimpleDocTemplate(str(target),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=17*mm,bottomMargin=21*mm,title='Kamayo - 40 Videos Needed',author='Kamayo project team').build(story,onFirstPage=footer,onLaterPages=footer)
assert number==40
(DOCS/'FSL_VIDEOS_NEEDED.md').write_text('\n'.join(markdown),encoding='utf-8')
print(target)

# Inspect saved PDF structure and render every page for visual QA.
import pymupdf
pdf=pymupdf.open(target)
qa=ROOT/'tmp/pdfs/kamayo-40-videos'
qa.mkdir(parents=True,exist_ok=True)
full='\n'.join(page.get_text() for page in pdf)
assert all(item['filename'] in full for item in entries)
assert len([link for page in pdf for link in page.get_links() if link.get('uri')])==40
assert len(pdf)==4, f'Expected 4 pages, got {len(pdf)}; inspect layout.'
for i,page in enumerate(pdf):
    page.get_pixmap(matrix=pymupdf.Matrix(1.3,1.3)).save(qa/f'page-{i+1}.png')
print('Verified: 40 filenames, 40 clickable references, 20 assignments per contributor, 4 rendered pages.')
