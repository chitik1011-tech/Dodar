import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve('app/src/main/assets');
const types = {'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript',
  '.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml'};
const EXE = process.env.CHROME_BIN ||
  ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);

test('offline play, Stockfish response, hint and full review', { timeout: 240000 }, async () => {
  assert.ok(EXE, 'Chrome/Chromium browser must be installed to smoke-test the APK web UI');
  const server = createServer((req,res)=>{
    const pathname = new URL(req.url,'http://127.0.0.1').pathname;
    if (!pathname.startsWith('/assets/') || pathname.includes('..')) {
      res.writeHead(404);res.end();return;
    }
    const path = resolve(root,pathname.slice('/assets/'.length));
    if (!path.startsWith(root+'/') || !existsSync(path)) {
      res.writeHead(404);res.end();return;
    }
    res.setHeader('content-type',types[extname(path)]||'application/octet-stream');
    createReadStream(path).pipe(res);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath:EXE,headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage']});
    const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:1});
    const pageErrors=[];
    page.on('pageerror',error=>pageErrors.push(error.message));
    await page.goto('http://127.0.0.1:'+server.address().port+'/assets/index.html');
    assert.equal(await page.locator('#board .square').count(),64);
    assert.equal(await page.locator('#setupScreen').isVisible(),true);
    assert.equal(await page.locator('#botGrid button[data-bot]').count(),12);
    await page.screenshot({path:'/tmp/dodar-setup.png'});
    await page.locator('#botGrid [data-bot="lena"]').click();
    await page.locator('#pieceChoices [data-pieces="modern"]').click();
    await page.locator('#modeChoices [data-mode="auto"]').click();
    await page.locator('#launchGameBtn').click();
    assert.equal(await page.locator('#setupScreen').isVisible(),false);
    assert.equal(await page.locator('#opponentName').innerText(),'Лена');
    const queen=page.locator('[data-square="d1"] img.piece');
    assert.match(await queen.getAttribute('src'),/^data:image\/svg\+xml/);
    await page.waitForFunction(()=>!document.querySelector('#hintArrow').hasAttribute('hidden'),null,{timeout:45000});
    assert.ok((await page.locator('#hintArrowPath').getAttribute('d')).includes(' L '));
    assert.equal(await page.locator('#board .hint-from,#board .hint-to').count(),0);
    await page.evaluate(()=>window._stableCell=document.querySelector('[data-square="e2"]'));
    await page.locator('[data-square="e2"]').click();
    assert.equal(await page.evaluate(()=>window._stableCell===document.querySelector('[data-square="e2"]')),true);
    assert.equal(await page.locator('[data-square="e2"]').evaluate(e=>e.classList.contains('selected')),true);
    await page.locator('[data-square="e2"]').click();
    assert.equal(await page.locator('[data-square="e2"]').evaluate(e=>e.classList.contains('selected')),false);
    const from=await page.locator('[data-square="e2"]').boundingBox();
    const to=await page.locator('[data-square="e4"]').boundingBox();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await page.mouse.down();
    await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10});
    await page.mouse.up();
    await page.waitForFunction(()=>document.querySelector('#moves').textContent.includes('e4'),null,{timeout:10000});
    await page.waitForFunction(()=>document.querySelector('#moves').textContent.includes('e4') &&
      document.querySelectorAll('#moves .move-cell').length>=2 &&
      document.querySelector('#moves .move-cell:nth-child(3)')?.textContent?.trim().length>0,
      null,{timeout:50000});
    await page.waitForFunction(()=>!document.querySelector('#hintArrow').hasAttribute('hidden'),null,{timeout:45000});
    await page.screenshot({path:'/tmp/dodar-game.png'});
    await page.locator('#autoHintBtn').click();
    assert.equal(await page.locator('#hintArrow').getAttribute('hidden'),'');
    await page.locator('#hintBtn').click();
    await page.waitForFunction(()=>!document.querySelector('#hintArrow').hasAttribute('hidden'),null,{timeout:45000});
    await page.locator('#reviewBtn').click();
    assert.equal(await page.locator('#reviewPanel').isVisible(),true);
    assert.equal(await page.locator('#boardReviewControls').isVisible(),true);
    assert.equal(await page.locator('#moveCursor').innerText(),'0 / 2');
    assert.ok((await page.locator('#nextBtn').boundingBox()).y<780);
    await page.locator('#nextBtn').click();
    assert.equal(await page.locator('#moveCursor').innerText(),'1 / 2');
    await page.locator('#prevBtn').click();
    assert.equal(await page.locator('#moveCursor').innerText(),'0 / 2');
    await page.waitForFunction(()=>document.querySelector('#reviewProgress').textContent.includes('Готово:'),
      null,{timeout:50000});
    assert.notEqual(await page.locator('#whiteAccuracy').innerText(),'—');
    assert.ok(await page.locator('#reviewStats .review-stat-row').count()>0);
    await page.locator('#nextBtn').click();
    assert.equal(await page.locator('#moveCursor').innerText(),'1 / 2');
    assert.ok(await page.locator('#hintArrow').getAttribute('hidden')===null || await page.locator('#playedArrow').getAttribute('hidden')===null);
    assert.equal(await page.locator('#board .hint-from,#board .hint-to').count(),0);
    await page.locator('#lastBtn').click();
    assert.equal(await page.locator('#moveCursor').innerText(),'2 / 2');
    await page.locator('#reviewRetryBtn').click();
    assert.equal(await page.locator('#reviewMove').innerText(),'Найди лучший ход');
    await page.screenshot({path:'/tmp/dodar-smoke.png',fullPage:true});
    await page.locator('#exitReviewBtn').click();
    await page.locator('#openBotsBtn').click();
    assert.equal(await page.locator('#setupScreen').isVisible(),true);
    await page.locator('#matchChoices [data-match="friend"]').click();
    assert.equal(await page.locator('#botGrid').isVisible(),false);
    await page.locator('#timeChoices [data-time="60"]').click();
    await page.locator('#friendCoach').check();
    await page.locator('#launchGameBtn').click();
    assert.equal(await page.locator('#opponentName').innerText(),'Чёрные');
    assert.equal(await page.locator('#playerName').innerText(),'Белые');
    assert.equal(await page.locator('#bottomClock').innerText(),'1:00');
    assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('bullet-mode')),true);
    await page.waitForFunction(()=>!document.querySelector('#cornerHint').hidden,null,{timeout:45000});
    assert.match(await page.locator('#cornerHint').innerText(),/Совет: [a-h][1-8]–[a-h][1-8]/);
    assert.equal(await page.locator('#hintArrow').getAttribute('hidden'),'');
    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    assert.equal(await page.locator('[data-square="e4"] img.piece').count(),1);
    assert.equal(await page.locator('#topClock').evaluate(e=>e.classList.contains('clock-active')),true);
    assert.equal(await page.locator('#cornerHint').isVisible(),false);
    await page.locator('[data-square="e7"]').click();
    await page.locator('[data-square="e5"]').click();
    assert.equal(await page.locator('[data-square="e5"] img.piece').count(),1);
    assert.equal(await page.locator('#bottomClock').evaluate(e=>e.classList.contains('clock-active')),true);
    await page.waitForFunction(()=>!document.querySelector('#cornerHint').hidden,null,{timeout:45000});
    await page.locator('#openBotsBtn').click();
    await page.locator('#timeChoices [data-time="300"]').click();
    await page.locator('#friendCoach').uncheck();
    await page.locator('#launchGameBtn').click();
    assert.equal(await page.locator('#bottomClock').innerText(),'5:00');
    assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('bullet-mode')),false);
    await page.locator('#openBotsBtn').click();
    await page.locator('#timeChoices [data-time="0"]').click();
    await page.locator('#friendAutoFlip').check();
    await page.locator('#launchGameBtn').click();
    assert.equal(await page.locator('#bottomClock').isVisible(),false);
    assert.equal(await page.locator('#cornerHint').isVisible(),false);
    assert.equal(await page.locator('#autoFlipBtn').getAttribute('aria-pressed'),'true');
    const angle=()=>page.locator('#board').getAttribute('data-piece-angle');
    const firstSquare=()=>page.locator('#board .square').first().getAttribute('data-square');
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'0');
    await page.evaluate(()=>window.fixedCell=document.querySelector('[data-square="a8"]'));
    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'180');
    assert.equal(await page.locator('#playerName').innerText(),'Белые');
    assert.equal(await page.locator('#opponentName').innerText(),'Чёрные');
    assert.equal(await page.evaluate(()=>window.fixedCell===document.querySelector('[data-square="a8"]')),true);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-square="a8"] .piece')).transform==='matrix(-1, 0, 0, -1, 0, 0)');
    await page.locator('[data-square="e7"]').click();
    await page.locator('[data-square="e5"]').click();
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'0');
    await page.locator('#undoBtn').click();
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'180');
    await page.locator('#autoFlipBtn').click();
    assert.equal(await angle(),'0');
    await page.locator('#flipBtn').click();
    assert.equal(await firstSquare(),'h1');
    await page.locator('#autoFlipBtn').click();
    assert.equal(await firstSquare(),'h1');
    assert.equal(await angle(),'0');
    await page.locator('#flipBtn').click();
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'180');
    await page.reload();
    assert.equal(await firstSquare(),'a8');
    assert.equal(await angle(),'180');
    assert.equal(await page.locator('#autoFlipBtn').getAttribute('aria-pressed'),'true');
    for(const theme of ['cats','capy','pixel']){
      await page.locator('#openBotsBtn').click();
      assert.equal(await page.locator('#pieceChoices [data-pieces]').count(),5);
      assert.equal(await page.locator('#pieceChoices [data-pieces="'+theme+'"] img').count(),3);
      await page.locator('#pieceChoices [data-pieces="'+theme+'"]').click();
      await page.locator('#launchGameBtn').click();
      assert.equal(await page.locator('#board img.piece').count(),32);
      assert.equal(await page.locator('[data-square="e1"] .piece').getAttribute('data-piece'),theme+'wk');
      await page.waitForFunction(()=>[...document.querySelectorAll('#board img.piece')].every(i=>i.complete&&i.naturalWidth>0));
      await page.screenshot({path:'/tmp/dodar-'+theme+'.png'});
    }
    await page.setViewportSize({width:320,height:680});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.setViewportSize({width:393,height:873});
    await page.screenshot({path:'/tmp/dodar-game.png'});
    await page.locator('#openBotsBtn').click();
    await page.locator('#memeEntry').click();
    await page.waitForURL('**/meme.html');
    await page.locator('#memeOpponent [data-mode="friend"]').click();
    await page.locator('#memeRotate').check();
    await page.locator('#memeStart').click();
    assert.equal(await page.locator('#memeBoard .square').count(),64);
    assert.equal(await page.locator('#memeBoard img.piece').count(),32);
    // Frog c1 leaps to c3 through its own pawn on c2.
    await page.locator('#memeBoard [data-square="c1"]').click();
    assert.ok(await page.locator('#memeBoard [data-square="c3"]').evaluate(e=>e.classList.contains('possible')));
    await page.locator('#memeBoard [data-square="c3"]').click();
    assert.equal(await page.locator('#memeBoard [data-square="c3"]').getAttribute('data-piece'),'wf');
    assert.match(await page.locator('#memeStatus').innerText(),/Чёрные/);
    await page.locator('#memeUndo').click();
    assert.equal(await page.locator('#memeBoard [data-square="c1"]').getAttribute('data-piece'),'wf');
    await page.locator('#memeReset').click();
    await page.locator('#memeOpponent [data-mode="bot"]').click();
    await page.locator('#memeStart').click();
    await page.locator('#memeBoard [data-square="c1"]').click();
    await page.locator('#memeBoard [data-square="c3"]').click();
    await page.waitForFunction(()=>document.querySelector('#memeStatus').textContent.includes('Белые'),null,{timeout:15000});
    assert.deepEqual(pageErrors,[]);
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
