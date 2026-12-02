/* Local QA against an already running Kamayo server; no account or private data. */
const { chromium } = require('../../../Studio/schneizel-studio/node_modules/playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:3015';
const out = path.resolve('.local/media-repair-2026-12-03');
fs.mkdirSync(out, { recursive: true });
const results = { base, images: [], videos: [], stages: [], viewports: [], errors: [] };
async function navigate(page, name) {
  const mobile = await page.locator('.bottom-nav').isVisible();
  if (mobile) return page.locator('.bottom-nav').getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: name === 'Dictionary' ? 'Explore' : 'Learn', exact: true }).first().click();
  await page.getByRole('button', { name: name === 'Learn' ? /Learning journey/ : /Dictionary/ }).first().click();
}
async function loadImages(page) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(async image => { image.loading = 'eager'; try { await image.decode(); } catch {} }));
  });
  const broken = await page.locator('img').evaluateAll(images => images.filter(i => i.complete && !i.naturalWidth).map(i => i.src));
  assert.deepEqual(broken, []);
}
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => { localStorage.setItem('kamayo-guest', '1'); localStorage.setItem('kamayo-preview-v1', JSON.stringify({ onboarding: true })); });
    const page = await context.newPage();
    page.on('pageerror', error => results.errors.push(error.message));
    await page.goto(base); await navigate(page, 'Dictionary');
    await page.getByRole('button', { name: 'Open hello', exact: true }).waitFor();
    await loadImages(page);
    await page.screenshot({ path: path.join(out, 'dictionary-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Open hello', exact: true }).click();
    let dialog = page.getByRole('dialog');
    await dialog.locator('video').waitFor();
    await dialog.getByRole('button', { name: 'Play', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > .25);
    results.playback = await dialog.locator('video').evaluate(v => ({ time: v.currentTime, width: v.videoWidth, height: v.videoHeight, error: v.error?.message || null }));
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
    await dialog.getByRole('button', { name: '0.5×', exact: true }).click();
    assert.equal(await dialog.locator('video').evaluate(v => v.playbackRate), .5);
    await dialog.getByRole('button', { name: 'Video reference frame', exact: true }).click();
    await loadImages(page);
    await dialog.getByRole('button', { name: 'Context images', exact: true }).click();
    await loadImages(page);
    await page.screenshot({ path: path.join(out, 'dictionary-context.png'), fullPage: true });
    await page.keyboard.press('Escape');
    await page.getByRole('textbox', { name: 'Search Filipino or English signs and phrases' }).fill('nanay');
    await page.getByRole('button', { name: 'Open mother', exact: true }).click();
    await page.getByRole('dialog').locator('img[src^="/api/context-images/"]').first().waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Clear search', exact: true }).click();
    await navigate(page, 'Learn');
    for (let stage = 0; stage < 5; stage++) {
      await page.getByRole('combobox', { name: 'Learning stage' }).selectOption(String(stage));
      assert.equal(await page.locator('.map-level').count(), 20);
      assert.equal(await page.locator('.map-level.locked, .map-level.upcoming').count(), 0);
      await page.locator('.map-level').nth(stage === 0 ? 1 : 0).click();
      dialog = page.getByRole('dialog');
      await dialog.locator('.lesson-materials').waitFor();
      await loadImages(page);
      const imageCount = await dialog.locator('img[src^="/api/context-images/"]').count();
      assert.ok(imageCount > 0, `Stage ${stage+1} has no context images`);
      if (stage === 0) assert.equal(await dialog.locator('video').count(), 1);
      results.stages.push({ stage: stage+1, images: imageCount, videos: await dialog.locator('video').count(), title: await dialog.locator('h2').textContent() });
      await page.screenshot({ path: path.join(out, `stage-${stage+1}-lesson.png`) });
      const previousTitle = await dialog.locator('h2').textContent();
      await dialog.getByRole('button', { name: 'Next lesson', exact: true }).click();
      assert.notEqual(await dialog.locator('h2').textContent(), previousTitle);
      await page.keyboard.press('Escape');
    }
    // Orientation itself also includes the supplied media, not just the later practice dialog.
    await page.getByRole('combobox', { name: 'Learning stage' }).selectOption('0');
    await page.locator('.map-level').first().click();
    await page.getByRole('dialog').locator('video').waitFor();
    results.orientationHasVideo = true;
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Home', exact: true }).first().click();
    await page.locator('.mini-stop.stop-1 button').click();
    await page.getByRole('dialog').getByRole('heading', { name: 'First greetings', exact: true }).waitFor();
    results.homeLessonOpensDirectly = true;
    await page.keyboard.press('Escape');
    await page.getByRole('combobox', { name: 'Learning stage' }).selectOption('0');
    await page.locator('.map-level').last().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Next lesson', exact: true }).click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Parents and caregivers', exact: true }).waitFor();
    assert.equal(await page.getByRole('combobox', { name: 'Learning stage' }).inputValue(), '1');
    results.stageBoundaryNavigation = true;
    await page.keyboard.press('Escape');
    for (const width of [360,390,768,1440]) {
      await page.setViewportSize({ width, height: 900 });
      await navigate(page, 'Dictionary'); await loadImages(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow <= 3, `${width}px viewport overflowed by ${overflow}`);
      await page.getByRole('button', { name: 'Open hello', exact: true }).click();
      const bounds = await page.getByRole('dialog').boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x+bounds.width <= width+1);
      await dialog.locator('video').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `dictionary-${width}-player.png`) });
      await page.keyboard.press('Escape');
      results.viewports.push({ width, overflow });
    }
    // Fixed IDs must serve real files, including byte ranges for seekable videos.
    const manifest = JSON.parse(fs.readFileSync('src/contextImageManifest.json', 'utf8'));
    for (const image of manifest) {
      const response = await page.request.get(`${base}/api/context-images/${image.id}`, { headers: { range: 'bytes=0-15' } });
      assert.equal(response.status(),206); assert.equal((await response.body()).length,16);
      results.images.push(image.id);
    }
    const inventory = JSON.parse(fs.readFileSync('.local/materials-review/inventory.json','utf8'));
    for (const clip of inventory) {
      const response = await page.request.get(`${base}/api/materials/${clip.id}`, { headers: { range: 'bytes=0-15' } });
      assert.equal(response.status(),206); assert.equal((await response.body()).length,16);
      const poster = await page.request.get(`${base}/api/materials/${clip.id}?image=poster`);
      assert.equal(poster.status(),200);
      results.videos.push(clip.id);
    }
    assert.equal((await page.request.get(`${base}/api/materials/not-in-manifest`)).status(),404);
    assert.deepEqual(results.errors,[]);
    fs.writeFileSync(path.join(out,'UI_VERIFICATION.json'),JSON.stringify(results,null,2));
    console.log(JSON.stringify({ playback: results.playback, stages: results.stages, images: results.images.length, videos: results.videos.length, viewports: results.viewports, errors: results.errors },null,2));
  } finally { await browser.close(); }
})().catch(error => { fs.writeFileSync(path.join(out,'failure.txt'),error.stack); console.error(error); process.exit(1); });
