// Serve the static export on loopback and run READER_URL=http://127.0.0.1:3000 node --test scripts/reader.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

test('the excerpt stays in reach on short screens and from old bookmarks', async t => {
  const base = new URL(process.env.READER_URL || 'http://127.0.0.1:3000');
  assert.equal(base.protocol, 'http:');
  assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({reducedMotion: 'reduce', serviceWorkers: 'block'});
  await page.route('**/*', route => {
    const req = route.request();
    return req.method() === 'GET' && new URL(req.url()).origin === base.origin
      ? route.continue() : route.abort();
  });
  await page.goto(base.origin);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320,568], [390,844], [568,320], [740,360], [768,1024], [1440,900]]) {
    await page.setViewportSize({width, height});
    for (const name of ['h1', '.pitch', '.action', '.text-action']) {
      const r = await page.locator('.lead '+name).boundingBox();
      assert.ok(r && r.height > 0 && r.y >= 0 && r.y + r.height <= height + 1,
        name+' must fit the first screen at '+width+' x '+height);
    }
  }
  for (const route of ['/#reader', '/book/#reader']) {
    await page.goto(base.origin+route);
    const link = page.locator('a#reader[href="/read/"]');
    assert.equal(await link.count(), 1);
    await link.press('Enter');
    await page.waitForURL(base.origin+'/read/');
    assert.ok(await page.locator('main blockquote').count() > 0);
    // Letters are offered on this page, but only after the excerpt. Nothing gates the reading.
    assert.ok(await page.evaluate(() => {
      const last = [...document.querySelectorAll('main blockquote')].pop(), form = document.querySelector('main form');
      return !form || !!(last.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING);
    }), 'a form comes before the excerpt');
    await page.goBack();
    await page.locator('a#reader:focus').waitFor({timeout: 5000});
  }
});

test('the melt has a direct scene and an on-demand film when motion is off', async t => {
  const base = new URL(process.env.READER_URL || 'http://127.0.0.1:3000');
  assert.equal(base.protocol, 'http:');
  assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width:390, height:844}, reducedMotion:'reduce'});
  let movieRequests = 0;
  await page.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.pathname.endsWith('.mp4')) movieRequests++;
    return request.method()==='GET' && url.origin===base.origin ? route.continue() : route.abort();
  });
  await page.goto(base.origin+'/?mode=daylight#melt');
  const link = page.locator('a.watch');
  assert.equal(await link.count(), 1);
  assert.equal(await link.getAttribute('href'), '/video/darnell-melt.mp4');
  assert.equal(movieRequests, 0);
  assert.equal(await page.locator('.film canvas').count(), 0);
  const scene = await page.locator('#melt .frame').boundingBox();
  assert.ok(scene && scene.y >= 0 && scene.y < 844);
  // Without motion the one-cell shot is three stills, each one screen tall with its words in view.
  for (const [width, height] of [[390,844], [1440,900]]) {
    await page.setViewportSize({width, height});
    for (const [id, still] of [['cell','cell-1'], ['inside','cell-2'], ['bond','cell-3']]) {
      const seen = await page.evaluate(id => {
        const section = document.getElementById(id);
        scrollTo(0, section.getBoundingClientRect().bottom + scrollY - innerHeight);
        const words = section.querySelector('.frame').getBoundingClientRect();
        return {tall: section.offsetHeight / innerHeight, top: words.top, bottom: words.bottom, still: getComputedStyle(section, '::before').backgroundImage};
      }, id);
      assert.ok(seen.tall < 1.3, id+' keeps the scroll length of the film');
      assert.ok(seen.top > 0 && seen.bottom <= height, id+' caption is off screen');
      assert.ok(seen.still.includes('/plates/'+still+'.webp'), id+' has the wrong still');
    }
  }
  const src = await link.getAttribute('href');
  const file = await page.request.get(base.origin+src,{maxRedirects:0});
  assert.ok(file.ok());
  assert.equal((await file.body()).subarray(4,8).toString(), 'ftyp');
});

test('static and reduced-motion readers open the excerpt without a page transition',async t=>{
  const base=new URL(process.env.READER_URL || 'http://127.0.0.1:3000');
  assert.equal(base.protocol,'http:');
  assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [javaScriptEnabled,reducedMotion] of [[false,'no-preference'],[true,'reduce']]){
    const page=await browser.newPage({javaScriptEnabled,reducedMotion,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const req=route.request();
      return req.method()==='GET' && new URL(req.url()).origin===base.origin
        ? route.continue() : route.abort();
    });
    await page.goto(base.origin+'/book/#reader');
    // A skipped navigation animation can still reject its ready promise.
    // Inspect the active rules because the rejection depends on load timing.
    const animated=await page.evaluate(()=>{
      const optedIn=rules=>[...rules].some(rule=>{
        if(rule.media&&!matchMedia(rule.media.mediaText).matches)return false;
        if(rule.cssRules)return optedIn(rule.cssRules);
        return rule.cssText.startsWith('@view-transition') && rule.navigation==='auto';
      });
      return [...document.styleSheets].some(sheet=>optedIn(sheet.cssRules));
    });
    assert.equal(animated,false,'reader still opts in to cross-document animation');
    await page.locator('a#reader').click();
    await page.waitForURL(base.origin+'/read/');
    assert.ok(await page.locator('main blockquote').count()>0);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});
