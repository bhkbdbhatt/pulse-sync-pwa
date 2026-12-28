import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { once } from 'node:events';
const root=resolve('public-build');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
    res.setHeader('content-type',mime[extname(path)]??'application/octet-stream');
    res.end(await readFile(path));
  }catch{res.writeHead(404).end();}
}).listen(0,'127.0.0.1');
await once(server,'listening');
let browser;
try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.vibrationRequests=[];
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.vibrationRequests.push(p);return true;}});
  });
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.getByText('Local mode',{exact:true}).waitFor();
  assert.ok(await page.locator('#demo').isHidden());
  assert.equal(await page.locator('#device-list option').count(),1);
  assert.ok(await page.locator('#partner').isDisabled());
  await page.click('#phone-play');
  await page.waitForFunction(()=>window.vibrationRequests.length>0);
  assert.deepEqual(await page.evaluate(()=>window.vibrationRequests[0]),[180]);
  await page.click('.floating-thumb-btn');
  await page.waitForFunction(()=>window.vibrationRequests.includes(0));
  await page.getByRole('tab',{name:'Sound'}).click();
  await page.click('#audio-play');
  await page.getByText('Soundscape playing locally.').waitFor();
  await page.click('#audio-stop');
  await page.getByText('Audio off.').waitFor();
  await page.getByRole('tab',{name:'Sensory'}).click();
  await page.click('#breath-toggle');
  await page.getByText(/Inhale ·/).waitFor();
  await page.keyboard.press('Escape');
  await page.getByText('Ready',{exact:true}).waitFor();
  await page.getByRole('tab',{name:'Games'}).click();
  await page.click('#history-start');
  await page.click('#history-save');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pulse-local-history-v1')).length),1);
  await page.click('#history-clear');
  await page.getByText('No saved sessions.').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: static local mode, mock vibration API, audio, breathing, history');
}finally{await browser?.close();server.close();}
