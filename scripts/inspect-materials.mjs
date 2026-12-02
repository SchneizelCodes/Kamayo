import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/materials.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const module = { exports: {} };
new Function('exports', 'module', source)(module.exports, module);
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('promo-video/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const ffprobe = process.env.FFPROBE_PATH || path.join(path.dirname(ffmpeg), 'ffprobe.exe');
if (!existsSync(ffmpeg) || !existsSync(ffprobe)) throw new Error('Set FFMPEG_PATH and FFPROBE_PATH to installed tools.');
const out = path.resolve('.local/materials-review');
mkdirSync(out, { recursive: true });
const inventory = [];
for (const [i, media] of module.exports.contributedMedia.entries()) {
  const file = path.resolve('Materials/Basic greeting FSL', media.filename);
  const metadata = JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file], { encoding: 'utf8', windowsHide: true }));
  const video = metadata.streams.find(s => s.codec_type === 'video');
  const duration = Number(metadata.format.duration);
  const poster = path.join(out, `${media.id}.jpg`);
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, duration * 0.35)), '-i', file, '-frames:v', '1', '-vf', 'scale=480:-2', poster], { windowsHide: true });
  const preview = path.join(out, `${media.id}.mp4`);
  if (!existsSync(preview)) {
    // Preserve the complete portrait frame and audio. No cropping, reversal, mirroring or generated motion.
    execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-vf', 'scale=720:-2', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', preview], { windowsHide: true });
  }
  // Numbered copies make a local contact sheet without filename/glob ambiguity on Windows.
  const { copyFileSync } = await import('node:fs');
  copyFileSync(poster, path.join(out, `${String(i + 1).padStart(2, '0')}.jpg`));
  inventory.push({ id: media.id, filename: media.filename, duration, bytes: Number(metadata.format.size), width: video.width, height: video.height, codec: video.codec_name, rotation: video.side_data_list?.find(s => s.rotation !== undefined)?.rotation || 0, hasAudio: metadata.streams.some(s => s.codec_type === 'audio'), review: 'Technical inspection only; FSL meaning and permission unverified.' });
}
writeFileSync(path.join(out, 'inventory.json'), JSON.stringify(inventory, null, 2));
console.log(JSON.stringify({ count: inventory.length, totalSeconds: Math.round(inventory.reduce((n, m) => n + m.duration, 0)), totalBytes: inventory.reduce((n, m) => n + m.bytes, 0), formats: [...new Set(inventory.map(m => `${m.width}x${m.height} ${m.codec}`))], output: out }, null, 2));
