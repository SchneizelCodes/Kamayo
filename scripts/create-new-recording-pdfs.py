"""Build separate assignment PDFs: 40 NEW recordings, 20 per contributor."""
import json
from collections import Counter
from html import escape
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether, PageBreak
import pymupdf

ROOT=Path(__file__).resolve().parents[1]; DOCS=ROOT/'docs'
data=json.loads((DOCS/'FSL_SUBMISSION_40.json').read_text(encoding='utf-8'))
sources=json.loads((DOCS/'FSL_VIDEO_REFERENCES.json').read_text(encoding='utf-8'))['sources']
entries=data['entries']
assert len(entries)==40 and not any(e['existingFile'] for e in entries)
assert Counter(e['owner'] for e in entries)=={owner:20 for owner in data['owners']}
out=ROOT/'output/pdf'; out.mkdir(parents=True,exist_ok=True)
qa=ROOT/'tmp/pdfs/kamayo-40-new'; qa.mkdir(parents=True,exist_ok=True)
ink,teal,gray=map(colors.HexColor,['#203630','#176B59','#52615B'])
styles={
 'title':ParagraphStyle('title',fontName='Helvetica-Bold',fontSize=17,leading=21,textColor=ink,spaceAfter=6),
 'owner':ParagraphStyle('owner',fontName='Helvetica-Bold',fontSize=14,leading=18,textColor=teal,spaceAfter=6),
 'intro':ParagraphStyle('intro',fontName='Helvetica',fontSize=9.5,leading=12.5,textColor=gray,spaceAfter=8),
 'stage':ParagraphStyle('stage',fontName='Helvetica-Bold',fontSize=10.5,leading=14,textColor=teal,spaceBefore=9,spaceAfter=6),
 'file':ParagraphStyle('file',fontName='Helvetica-Bold',fontSize=9.5,leading=12.5,textColor=ink,spaceAfter=2),
 'body':ParagraphStyle('body',fontName='Helvetica',fontSize=9.5,leading=12.5,textColor=ink),
 'ref':ParagraphStyle('ref',fontName='Helvetica',fontSize=8.7,leading=11.5,textColor=teal),
}
def p(text,style):return Paragraph(text,styles[style])
def clean(text):return text.replace('—','-').replace('–','-').replace('’',"'")
def footer(canvas,doc):
    canvas.saveState(); canvas.setStrokeColor(colors.HexColor('#D9E1DD'))
    canvas.line(18*mm,15*mm,A4[0]-18*mm,15*mm)
    canvas.setFont('Helvetica',8);canvas.setFillColor(gray)
    canvas.drawString(18*mm,10*mm,'New recordings only | Prepared 1 December 2026')
    canvas.drawRightString(A4[0]-18*mm,10*mm,f'Page {doc.page}')
    canvas.restoreState()

markdown=['# Kamayo videos needed - 40 NEW recordings','',
 '**40 new recordings, 20 per contributor. Previously supplied greeting/celebration clips are excluded.** The same new clips can be reused for lessons and the dictionary.','',
 'The earlier plan counting supplied clips toward the 40 is superseded. These five compact sections guide recording work; they do not change the app roadmap or certify fluency. Topic references still require a fluent FSL reviewer to confirm the exact expressions.','']
for owner in data['owners']:
    own=[e for e in entries if e['owner']==owner]
    filename='Kamayo_'+owner.replace(' ','_')+'_20_New_Videos.pdf'; target=out/filename
    markdown += [f'## {owner} - 20 new recordings','',f'[Download this assignment PDF](../output/pdf/{filename})','']
    story=[];number=0
    for part,stage_numbers in enumerate([[1,2,3],[4,5]]):
        if part:story.append(PageBreak())
        story += [p('KAMAYO | NEW VIDEOS TO RECORD','title'),p(escape(owner)+' - 20 new recordings','owner'),p(f'Part {part+1} of 2. Record every item in this assignment. Previously supplied materials are not included.','intro')]
        for stage in stage_numbers:
            title=f'Section {stage}: {data["stages"][stage-1]}'
            story.append(p(escape(title),'stage')); markdown += [f'### {title}','']
            for item in [e for e in own if e['stage']==stage]:
                number+=1;ref=sources[item['reference']]
                link=f'<link href="{escape(ref["url"],quote=True)}" color="#176B59"><u>{escape(clean(ref["title"]))}</u></link>'
                label='Practice model' if ref.get('referenceType')=='practice-model' else 'Topic reference'
                story.append(KeepTogether([p(f'{number:02d}. {escape(item["filename"])}','file'),p(escape(item['description']),'body'),p(label+': '+link,'ref'),Spacer(1,7)]))
                markdown += [f'- "{item["filename"]}" - {item["description"]} {label}: [{ref["title"]}]({ref["url"]}).','']
        if part:
            story += [Spacer(1,10),p('Recording checklist','stage'),p('Use natural speed, clear lighting and the full signing space. Show the face and both hands. Aim for about 3-8 seconds per short sign and 15-30 seconds per exchange, where natural.','intro'),p('Use fictional names. Reference links guide a topic or activity format; have a fluent FSL reviewer confirm the exact expression. Check orientation for the mirrored self-introduction source. Keep contributor permission and review references.','intro')]
    SimpleDocTemplate(str(target),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=17*mm,bottomMargin=21*mm,title='Kamayo - '+owner+' - 20 New Videos',author='Kamayo project team').build(story,onFirstPage=footer,onLaterPages=footer)
    pdf=pymupdf.open(target); full='\n'.join(page.get_text() for page in pdf)
    assert number==20 and len(pdf)==2
    assert all(e['filename'] in full for e in own)
    assert not any(e['filename'] in full for e in entries if e['owner']!=owner)
    assert len([link for page in pdf for link in page.get_links() if link.get('uri')])==20
    for i,page in enumerate(pdf):page.get_pixmap(matrix=pymupdf.Matrix(1.3,1.3)).save(qa/f'{owner.replace(" ","_")}-{i+1}.png')
    print(str(target))
(DOCS/'FSL_VIDEOS_NEEDED.md').write_text('\n'.join(markdown),encoding='utf-8')
print('Verified two separate PDFs: 20 new assignments and 20 reference links each; no assignment overlap.')
