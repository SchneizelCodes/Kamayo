const { chromium } = require('../../../Studio/schneizel-studio/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base=process.argv[2] || 'http://127.0.0.1:3015';
const out=path.resolve('.local/signer-presentation-qa');fs.mkdirSync(out,{recursive:true});
const manifest=Object.keys(JSON.parse(fs.readFileSync('src/generatedWebMedia.json','utf8')).clips).map(id=>({id}));
const result={base,layouts:[],media:[],errors:[]};
async function dictionary(page){
  if(await page.locator('.bottom-nav').isVisible()) await page.locator('.bottom-nav').getByRole('button',{name:'Dictionary',exact:true}).click();
  else {await page.getByRole('button',{name:'Explore',exact:true}).first().click();await page.getByRole('button',{name:/Dictionary/}).first().click();}
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const width of [360,390,768,1440]){
      const context=await browser.newContext({viewport:{width,height:900}});
      await context.addInitScript(()=>{localStorage.setItem('kamayo-guest','1');localStorage.setItem('kamayo-preview-v1',JSON.stringify({onboarding:true}));});
      const page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.message));
      let release;
      const gate=new Promise(resolve=>release=resolve);
      await page.route('**/media/signs/**',async route=>{
        if(!route.request().url().includes('.webp'))await gate;
        await route.continue();
      });
      await page.goto(base);await dictionary(page);
      await page.getByRole('button',{name:'Open hello',exact:true}).click();
      const dialog=page.getByRole('dialog');const video=dialog.locator('video');const stage=dialog.locator('.signer-stage');
      await video.waitFor();
      const before=await stage.boundingBox();assert.ok(before.width>100&&before.height>100);
      assert.equal(await video.evaluate(v=>v.readyState),0);
      await dialog.getByRole('button',{name:'Play',exact:true}).click();
      release();
      await page.waitForFunction(()=>{const v=document.querySelector('dialog video');return v&&v.readyState>=2;});
      const loaded=await stage.boundingBox();
      await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>.2);
      const playing=await stage.boundingBox();
      for(const box of [loaded,playing]){
        assert.ok(Math.abs(box.width-before.width)<1,`Width jumped at ${width}px`);
        assert.ok(Math.abs(box.height-before.height)<1,`Height jumped at ${width}px`);
        assert.ok(Math.abs(box.width/box.height-.75)<.003);
      }
      assert.equal(await video.evaluate(v=>v.muted),true);
      assert.deepEqual(await video.evaluate(v=>[v.videoWidth,v.videoHeight]),[720,960]);
      assert.ok(await dialog.locator('.signer-movement-steps li').count()>=2);
      await dialog.getByRole('button',{name:'Pause',exact:true}).click();
      await dialog.getByRole('button',{name:'0.5×',exact:true}).click();
      assert.equal(await video.evaluate(v=>v.playbackRate),.5);
      await dialog.getByRole('button',{name:'Hide notes',exact:true}).click();
      assert.equal(await dialog.locator('.signer-movement-steps').count(),0);
      await dialog.getByRole('button',{name:'Show notes',exact:true}).click();
      await page.screenshot({path:path.join(out,`player-${width}.png`),fullPage:true});
      await dialog.getByRole('button',{name:'Video reference frame',exact:true}).click();
      await page.waitForFunction(()=>{const im=document.querySelector('dialog .lesson-context-figure img');return im?.complete&&im.naturalWidth===720;});
      const image=dialog.locator('.lesson-context-figure > img');
      assert.equal(await image.evaluate(im=>im.naturalHeight),960);
      await page.screenshot({path:path.join(out,`reference-${width}.png`),fullPage:true});
      // An unavailable poster must show recovery text rather than a broken-image icon.
      if(width===390){
        await page.route(url=>url.pathname.startsWith('/media/signs/')&&url.pathname.endsWith('.webp'),r=>r.fulfill({status:404,body:''}));
        await dialog.getByRole('button',{name:'Video',exact:true}).click();
        await dialog.getByRole('button',{name:'Video reference frame',exact:true}).click();
        await dialog.locator('.lesson-context-figure img').evaluate(im=>{const u=new URL(im.src);u.searchParams.set('failure-test','1');im.src=u.href;});
        await dialog.getByRole('button',{name:'Retry image',exact:true}).waitFor();
        assert.equal(await dialog.locator('.lesson-context-figure img').count(),0);
        result.referenceFailureRecovery=true;
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=3);
      result.layouts.push({width,before,loaded,playing,muted:true,referenceLoaded:true});
      await page.unrouteAll({behavior:'wait'});
      if(width===390){
        await dialog.getByRole('button',{name:'Retry image',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('dialog .lesson-context-figure img')?.naturalWidth===720);
        result.referenceRetryLoaded=true;
      }
      await page.keyboard.press('Escape');
      if(await page.locator('.bottom-nav').isVisible())await page.locator('.bottom-nav').getByRole('button',{name:'Learn',exact:true}).click();
      else {await page.getByRole('button',{name:'Learn',exact:true}).first().click();await page.getByRole('button',{name:/Learning journey/}).first().click();}
      await page.getByRole('combobox',{name:'Learning stage'}).selectOption('0');
      for(const index of [0,1]){
        await page.locator('.map-level').nth(index).click();
        const lesson=page.getByRole('dialog');const lv=lesson.locator('video');
        await lv.waitFor();
        const box=await lesson.locator('.signer-stage').boundingBox();
        await lesson.getByRole('button',{name:'Play',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>.15);
        const after=await lesson.locator('.signer-stage').boundingBox();
        assert.ok(Math.abs(box.width-after.width)<1&&Math.abs(box.height-after.height)<1);
        assert.ok(Math.abs(box.width/box.height-.75)<.003);
        await lesson.getByRole('button',{name:'Pause',exact:true}).click();
        assert.ok(await lesson.locator('.signer-movement-steps li').count()>=2);
        const choices=lesson.getByRole('combobox',{name:'Choose a clip'});
        if(await choices.count()){
          const previous=await lesson.locator('.signer-movement-steps').textContent();
          await choices.selectOption({index:1});
          assert.notEqual(await lesson.locator('.signer-movement-steps').textContent(),previous);
          await lesson.getByRole('button',{name:'Play',exact:true}).click();
          await page.waitForFunction(()=>document.querySelector('dialog video')?.readyState>=2);
        }
        await page.screenshot({path:path.join(out,`lesson-${index}-${width}.png`),fullPage:true});
        result.layouts.push({width,lesson:index,stablePlayback:true});
        await page.keyboard.press('Escape');
      }
      await context.close();
    }
    const fallback=await browser.newContext({viewport:{width:390,height:900}});
    await fallback.addInitScript(()=>{localStorage.setItem('kamayo-guest','1');localStorage.setItem('kamayo-preview-v1',JSON.stringify({onboarding:true}));});
    const fp=await fallback.newPage();
    await fp.route('**/media/signs/**/*.mp4',r=>r.fulfill({status:404,body:''}));
    await fp.goto(base);await dictionary(fp);
    await fp.getByRole('button',{name:'Open hello',exact:true}).click();
    await fp.getByRole('dialog').getByRole('button',{name:'Play',exact:true}).click();
    await fp.waitForFunction(()=>{const v=document.querySelector('dialog video');return v?.currentSrc.endsWith('.webm')&&v.currentTime>.2;});
    result.webmFallback=true;await fallback.close();
    const request=await browser.newContext();
    const generated=JSON.parse(fs.readFileSync('src/generatedWebMedia.json','utf8'));
    for(const id of Object.keys(generated.contexts)){
      const image=await request.request.get(`${base}/api/context-images/${id}`);
      assert.equal(image.status(),200,id);
      assert.ok(image.headers()['content-type'].includes('image/webp'),id);
      const bytes=await image.body();assert.equal(bytes.subarray(0,4).toString(),'RIFF',id);
    }
    result.contexts=Object.keys(generated.contexts).length;
    for(const media of manifest){
      const url=`${base}/api/materials/${media.id}`;
      const video=await request.request.get(`${url}?v=signer-v3`,{headers:{range:'bytes=0-15'}});
      assert.equal(video.status(),206,media.id);
      const image=await request.request.get(`${url}?image=poster&v=signer-v3`);
      assert.equal(image.status(),200,media.id);

      result.media.push({id:media.id,videoStatus:video.status(),posterStatus:image.status(),hasAudio:false});
    }
    assert.deepEqual(result.errors,[]);
    fs.writeFileSync(path.join(out,'VERIFICATION.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify({layouts:result.layouts.length,clips:result.media.length,errors:result.errors,recovery:result.referenceFailureRecovery}));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
