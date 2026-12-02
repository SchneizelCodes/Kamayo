/** Generate deployment assets during the build; never expose original Materials files. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import ffmpegStatic from 'ffmpeg-static';
const require=createRequire(import.meta.url);
const ts=require('typescript');
const source=ts.transpileModule(fs.readFileSync('src/materials.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
const mod={exports:{}};
new Function('exports','module','require',source)(mod.exports,mod,createRequire(path.resolve('src/materials.ts')));
const {contributedMedia,MATERIAL_MEDIA_VERSION}=mod.exports;
const ffmpeg=process.env.FFMPEG_PATH || ffmpegStatic;
if(!ffmpeg || !fs.existsSync(ffmpeg))throw new Error('FFmpeg build encoder unavailable. Install the approved ffmpeg-static package or set FFMPEG_PATH.');
const dir=path.resolve('public/media/signs',MATERIAL_MEDIA_VERSION);fs.mkdirSync(dir,{recursive:true});
const url='/media/signs/'+MATERIAL_MEDIA_VERSION;
const output={version:MATERIAL_MEDIA_VERSION,clips:{},contexts:{}};
const hash=(file,config)=>createHash('sha256').update(fs.readFileSync(file)).update(JSON.stringify(config)).digest('hex').slice(0,16);
const run=args=>{
  const target=args.at(-1), ext=path.extname(target);
  const temporary=target.slice(0,-ext.length)+'.working'+ext;
  try {
    execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args.slice(0,-1),temporary],{windowsHide:true,stdio:['ignore','ignore','pipe'],maxBuffer:8*1024*1024});
    fs.renameSync(temporary,target);
  } finally { if(fs.existsSync(temporary))fs.unlinkSync(temporary); }
};
for(const item of contributedMedia){
  const input=path.resolve('Materials/Basic greeting FSL',item.filename);
  const key=hash(input,{version:MATERIAL_MEDIA_VERSION,top:item.cropTop,poster:item.posterTime,encoder:'ffmpeg-static-5.2.0-h264-crf23-vp9-crf32-720x960'});
  const stem=item.id+'.'+key;
  const mp4=path.join(dir,stem+'.mp4'),webm=path.join(dir,stem+'.webm'),poster=path.join(dir,stem+'.webp');
  const vf=`crop=iw:ih-${item.cropTop}:0:${item.cropTop},scale=720:960:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=720:960:(ow-iw)/2:(oh-ih)/2:color=0x152e27,setsar=1`;
  if(!fs.existsSync(mp4))run(['-i',input,'-map','0:v:0','-vf',vf,'-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-an','-movflags','+faststart',mp4]);
  // Re-encode the complete picture stream, rather than copying an incompatible/frozen WebM.
  if(!fs.existsSync(webm))run(['-i',input,'-map','0:v:0','-vf',vf,'-c:v','libvpx-vp9','-b:v','0','-crf','32','-deadline','good','-cpu-used','4','-row-mt','1','-pix_fmt','yuv420p','-an',webm]);
  if(!fs.existsSync(poster))run(['-ss',String(item.posterTime),'-i',mp4,'-frames:v','1','-c:v','libwebp','-quality','82',poster]);
  output.clips[item.id]={mp4:`${url}/${stem}.mp4`,webm:`${url}/${stem}.webm`,poster:`${url}/${stem}.webp`};
  console.log('Web media ready:',item.id);
}
const pictures=JSON.parse(fs.readFileSync('src/contextImageManifest.json','utf8'));
for(const item of pictures){
  const input=path.resolve('Materials/Image Materials',item.filename);
  const key=hash(input,{version:'webp-82-960'});const filename=`context-${item.id}.${key}.webp`;
  const file=path.join(dir,filename);
  if(!fs.existsSync(file))run(['-i',input,'-vf','scale=960:960:force_original_aspect_ratio=decrease','-frames:v','1','-c:v','libwebp','-quality','82',file]);
  output.contexts[item.id]=`${url}/${filename}`;
}
fs.writeFileSync('src/generatedWebMedia.json',JSON.stringify(output,null,2)+'\n');
console.log(`Deployment assets: ${contributedMedia.length} silent MP4/WebM/poster sets, ${pictures.length} WebP pictures.`);
