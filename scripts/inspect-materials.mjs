import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, renameSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/materials.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const module = { exports: {} };
new Function('exports', 'module', 'require', source)(module.exports, module, createRequire(path.resolve('src/materials.ts')));
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('promo-video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const ffprobe = process.env.FFPROBE_PATH || path.join(path.dirname(ffmpeg), 'ffprobe.exe');
if (!existsSync(ffmpeg) || !existsSync(ffprobe)) throw new Error('Set FFMPEG_PATH and FFPROBE_PATH to installed tools.');
const { contributedMedia, MATERIAL_MEDIA_VERSION, MATERIAL_FRAME } = module.exports;
const out = path.resolve('.local/materials-review', MATERIAL_MEDIA_VERSION);
mkdirSync(out, { recursive: true });
const inventory = [];
for (const [i, media] of contributedMedia.entries()) {
  const file = path.resolve('Materials/Basic greeting FSL', media.filename);
  const metadata = JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file], { encoding: 'utf8', windowsHide: true }));
  const video = metadata.streams.find(s => s.codec_type === 'video');
  const duration = Number(metadata.format.duration);
  const poster = path.join(out, `${media.id}.jpg`);
  const preview = path.join(out, `${media.id}.mp4`);
  const stamp = path.join(out, `${media.id}.json`);
  const sourceInfo = statSync(file);
  const key = JSON.stringify({ version: MATERIAL_MEDIA_VERSION, cropTop: media.cropTop, frame: MATERIAL_FRAME, sourceBytes: sourceInfo.size, sourceMtime: sourceInfo.mtimeMs });
  if (!existsSync(preview) || !existsSync(stamp) || readFileSync(stamp, 'utf8') !== key) {
    // Remove only reviewed unused headroom. Pad rather than crop raised fingers or the bottom.
    const vf = `crop=iw:ih-${media.cropTop}:0:${media.cropTop},scale=${MATERIAL_FRAME.width}:${MATERIAL_FRAME.height}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=${MATERIAL_FRAME.width}:${MATERIAL_FRAME.height}:(ow-iw)/2:(oh-ih)/2:color=0x152e27,setsar=1`;
    const temporary = path.join(out, `${media.id}.working.mp4`);
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-map', '0:v:0', '-vf', vf, '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', temporary], { windowsHide: true });
    renameSync(temporary, preview);
    writeFileSync(stamp, key);
  }
  // Poster is taken from the processed, silent video: identical crop, orientation and canvas.
  const temporaryPoster = path.join(out, `${media.id}.working.jpg`);
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.min(media.posterTime, duration - 0.12)), '-i', preview, '-frames:v', '1', temporaryPoster], { windowsHide: true });
  renameSync(temporaryPoster, poster);
  const output = JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', preview], { encoding: 'utf8', windowsHide: true }));
  const outputVideo = output.streams.find(stream => stream.codec_type === 'video');
  if (output.streams.some(stream => stream.codec_type === 'audio') || outputVideo.width !== MATERIAL_FRAME.width || outputVideo.height !== MATERIAL_FRAME.height || Math.abs(Number(output.format.duration) - duration) > 0.15) throw new Error(`Invalid silent demonstration: ${media.id}`);
  // Numbered copies make a local contact sheet without filename/glob ambiguity on Windows.
  const { copyFileSync } = await import('node:fs');
  copyFileSync(poster, path.join(out, `${String(i + 1).padStart(2, '0')}.jpg`));
  inventory.push({ id: media.id, filename: media.filename, duration, bytes: Number(metadata.format.size), width: video.width, height: video.height, codec: video.codec_name, rotation: video.side_data_list?.find(s => s.rotation !== undefined)?.rotation || 0, sourceHasAudio: metadata.streams.some(s => s.codec_type === 'audio'), cropTop: media.cropTop, outputWidth: outputVideo.width, outputHeight: outputVideo.height, hasAudio: false, outputDuration: Number(output.format.duration), review: 'Visible movements described from source samples; FSL label remains awaiting review.' });
  console.log(`Prepared silent signer clip: ${media.id}`);
}
writeFileSync(path.join(out, 'inventory.json'), JSON.stringify(inventory, null, 2));
console.log(JSON.stringify({ count: inventory.length, totalSeconds: Math.round(inventory.reduce((n, m) => n + m.duration, 0)), totalBytes: inventory.reduce((n, m) => n + m.bytes, 0), formats: [...new Set(inventory.map(m => `${m.width}x${m.height} ${m.codec}`))], output: out }, null, 2));
