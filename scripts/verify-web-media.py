"""Decode every generated picture stream; record deployment-media evidence."""
import json,subprocess,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent
tools=R.parents[1]/'Studio/output/v97-contact-motion-2026-12-03/tools'
probe=tools/'ffprobe.exe';ffmpeg=tools/'ffmpeg.exe'
manifest=json.loads((R/'src/generatedWebMedia.json').read_text())
records=[]
for ident,files in manifest['clips'].items():
    durations=[]
    for kind in ['mp4','webm']:
        p=R/'public'/files[kind].lstrip('/')
        info=json.loads(subprocess.check_output([str(probe),'-v','error','-count_frames','-show_streams','-show_format','-of','json',str(p)]))
        assert not any(s['codec_type']=='audio' for s in info['streams']),ident
        v=next(s for s in info['streams'] if s['codec_type']=='video')
        assert (v['width'],v['height'])==(720,960),ident
        assert int(v['nb_read_frames'])>20,ident
        subprocess.run([str(ffmpeg),'-v','error','-xerror','-i',str(p),'-f','null','-'],check=True,capture_output=True)
        duration=float(info['format']['duration']);durations.append(duration)
        records.append({'id':ident,'format':kind,'codec':v['codec_name'],'width':v['width'],'height':v['height'],'frames':int(v['nb_read_frames']),'duration':duration,'bytes':p.stat().st_size,'audioTracks':0,'decodeErrors':0})
    assert abs(durations[0]-durations[1])<.15,ident
out=R/'.local/web-media-verification.json';out.write_text(json.dumps(records,indent=2))
print(json.dumps({'clips':len(manifest['clips']),'streamsDecoded':len(records),'audioTracks':0,'contexts':len(manifest['contexts']),'totalVideoMB':round(sum(x['bytes'] for x in records)/1e6,2)}))
