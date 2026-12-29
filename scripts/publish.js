import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const target='public-build';
await rm(target,{recursive:true,force:true});
await mkdir(target,{recursive:true});
for(const file of ['index.html','manifest.json','pulse.svg','sw.js','css','dist','checkout.html','checkout.js','privacy.html','terms.html']) await cp(file,target+'/'+file,{recursive:true});
let endpoint='disabled';
if(process.env.PULSE_SIGNAL_URL){
  const url=new URL(process.env.PULSE_SIGNAL_URL);
  if(url.protocol!=='wss:' || url.username || url.password || url.hash || url.search) throw Error('PULSE_SIGNAL_URL must be a credential-free WSS endpoint');
  endpoint=url.href.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
}
const html=await readFile(target+'/index.html','utf8');
await writeFile(target+'/index.html',html.replace('name="pulse-signaling" content="same-origin"','name="pulse-signaling" content="'+endpoint+'"'));
