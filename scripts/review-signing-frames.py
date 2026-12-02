"""Local-only visual inspection; original contributor files remain unchanged."""
from pathlib import Path
import subprocess,json,os
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1]
FF=Path(os.environ.get('FFMPEG_PATH',str(ROOT/'promo-video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')))
OUT=ROOT/'.local/signer-framing-review'
OUT.mkdir(parents=True,exist_ok=True)
inventory=json.loads((ROOT/'.local/materials-review/inventory.json').read_text())
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14)
for item in inventory:
    folder=OUT/item['id'];folder.mkdir(exist_ok=True)
    source=ROOT/'Materials/Basic greeting FSL'/item['filename']
    # Twelve spaced samples per original, including the opening and the end.
    count=12
    board=Image.new('RGB',(4*216,3*404+30),'#18201d');draw=ImageDraw.Draw(board)
    draw.text((8,7),item['id']+' | full source frame, no mirroring',font=font,fill='white')
    for i in range(count):
        t=max(0,(float(item['duration'])-.12)*i/(count-1))
        image=folder/f'{i:02d}.jpg'
        if not image.exists():
            subprocess.run([str(FF),'-v','error','-y','-ss',str(t),'-i',str(source),'-frames:v','1','-vf','scale=216:384',str(image)],check=True,capture_output=True)
        x=i%4*216;y=30+i//4*404
        with Image.open(image) as im:board.paste(im,(x,y))
        # Candidate crop starts at 25% of source height; retain face and hands below.
        draw.line((x,y+96,x+216,y+96),fill='#efb84c',width=2)
        draw.text((x+4,y+385),f'{t:.2f}s',font=font,fill='white')
    board.save(OUT/(item['id']+'.jpg'),quality=92)
    print(item['id'],flush=True)
