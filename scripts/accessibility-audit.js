import {chromium} from 'playwright-core';import {createServer} from 'node:http';import {readFile,writeFile} from 'node:fs/promises';import {resolve,extname,sep} from 'node:path';import {once} from 'node:events';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),root=resolve('public-build');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))return res.writeHead(403).end();res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.writeHead(404).end();}}).listen(0,'127.0.0.1');
await once(server,'listening');let browser;const reports=[];
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await page.goto('http://127.0.0.1:'+server.address().port);
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 for(const studio of ['touch','sound','breath','wisdom','awareness','silence']){
  await page.click('[data-studio='+studio+']');
  const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
  reports.push({studio,violations:result.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>n.target)})),incomplete:result.incomplete.map(v=>v.id)});
 }
 const violations=reports.reduce((n,r)=>n+r.violations.length,0);
 console.log('Accessibility report:',JSON.stringify(reports));
 console.log('Accessibility findings:',violations,'(report, not certification)');
 if(violations>0)process.exitCode=1;
}finally{await writeFile('accessibility-report.json',JSON.stringify(reports,null,2));await browser?.close();server.close();}
