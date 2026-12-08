"""Build Kamayo's background-music playlist from the owner's Studio music library (2026-12-08).
Reads SFX Library/SFX_CATALOG.csv, keeps tracks whose licence allows app use, and writes
public/music/<id>.mp3 (96 kbps, loudness-matched) plus src/musicPlaylist.json.
Left out: M08 (stings under 10 s), M12 (known One Piece music) and any track marked 'check source'.
Usage: python3 scripts/build-music-playlist.py <SFX Library dir> [max_new]"""
import csv, json, os, subprocess, sys
lib = sys.argv[1]; limit = int(sys.argv[2]) if len(sys.argv) > 2 else 999
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'public', 'music'); os.makedirs(out, exist_ok=True)
MOODS = {'M01': 'Quiet piano', 'M02': 'Warm & hopeful', 'M03': 'Big moments', 'M04': 'Spooky', 'M05': 'Mystery', 'M06': 'Upbeat',
         'M07': 'Ambient', 'M09': 'Lo-fi', 'M10': 'Scene beds', 'M11': 'Adventure'}
tracks = []
def title(slug):
    t = slug.replace('SCENE-', '').replace('-', ' ').strip()
    for junk in (' short previ', ' short version', ' royalty free music', ' 30 sec', ' 30 se', ' 15 sec', ' loop 1 30', ' loop 2 30', ' loop'):
        t = t.replace(junk, '')
    return t[:1].upper() + t[1:]
for r in csv.DictReader(open(os.path.join(lib, 'SFX_CATALOG.csv'), encoding='utf-8')):
    g = r['id'][:3]
    if g not in MOODS or 'check source' in r['source']: continue
    tracks.append({'id': r['id'].lower(), 'title': title(r['usage']), 'mood': MOODS[g], 'seconds': round(float(r['dur_s'] or 0)), 'source': r['source'].split(' (')[0], 'path': r['path']})
extra = [{'id': 'kamayo-pages', 'title': 'Pages together', 'mood': 'Kamayo', 'seconds': 66, 'source': 'Gemini music', 'file': '/sfx/music-path.mp3'},
         {'id': 'nox-after-hours', 'title': 'After hours (Nox)', 'mood': 'Nox', 'seconds': 0, 'source': 'Owner', 'path': '../output/nox-job001-dont-open-the-door/Backrground Music/music_after_hours.mp4'}]
done = 0
for t in extra[1:] + tracks:
    dst = os.path.join(out, t['id'] + '.mp3'); t['file'] = '/music/' + t['id'] + '.mp3'
    if not os.path.exists(dst) and done < limit:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(lib, t['path']), '-vn', '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', '44100', '-ac', '2', '-b:a', '96k', dst], check=True)
        done += 1
    if os.path.exists(dst) and not t['seconds']:
        p = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst], capture_output=True, text=True)
        t['seconds'] = round(float(p.stdout.strip() or 0))
ready = [extra[0]] + [t for t in extra[1:] + tracks if os.path.exists(os.path.join(out, t['id'] + '.mp3'))]
for t in ready: t.pop('path', None)
json.dump(ready, open(os.path.join(root, 'src', 'musicPlaylist.json'), 'w'), indent=1)
print('converted', done, 'ready', len(ready), 'of', len(tracks) + 2)
