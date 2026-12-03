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

test('offline play, Stockfish response, hint and full review', { timeout: 125000 }, async () => {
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
    assert.equal(await page.locator('[data-square="d1"] .piece').textContent(),'♕');
    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();
    await page.waitForFunction(()=>document.querySelector('#moves').textContent.includes('e4'),null,{timeout:10000});
    await page.waitForFunction(()=>document.querySelector('#moves').textContent.includes('e4') &&
      document.querySelectorAll('#moves .move-cell').length>=2 &&
      document.querySelector('#moves .move-cell:nth-child(3)')?.textContent?.trim().length>0,
      null,{timeout:50000});
    await page.locator('#hintBtn').click();
    await page.waitForFunction(()=>!document.querySelector('#hintArrow').hidden,null,{timeout:45000});
    await page.locator('#reviewBtn').click();
    assert.equal(await page.locator('#reviewPanel').isVisible(),true);
    await page.waitForFunction(()=>document.querySelector('#reviewProgress').textContent.includes('Готово:'),
      null,{timeout:50000});
    assert.notEqual(await page.locator('#whiteAccuracy').innerText(),'—');
    await page.screenshot({path:'/tmp/dodar-smoke.png',fullPage:true});
    assert.deepEqual(pageErrors,[]);
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
});
