import assert from 'node:assert/strict';import {readFile,readdir,stat} from 'node:fs/promises';import {join} from 'node:path';
const root='public-build',html=await readFile(root+'/index.html','utf8'),sw=await readFile(root+'/sw.js','utf8');
for(const path of ['index.html','privacy.html','terms.html','checkout.html','checkout.js','dist/commercial.js'])assert.ok((await stat(root+'/'+path)).isFile());
for(const m of sw.matchAll(/'\.\/([^']+)'/g)){if(m[1]==='index.html'||m[1].includes('.'))await stat(root+'/'+m[1]);}
assert.ok(!html.includes('name="pulse-signaling" content="same-origin"'));
async function size(p){const s=await stat(p);if(s.isFile())return s.size;return (await Promise.all((await readdir(p)).map(x=>size(join(p,x))))).reduce((a,b)=>a+b,0);}
const bytes=await size(root);assert.ok(bytes<2_000_000,'Static payload exceeds 2 MB budget: '+bytes);console.log('Release files valid; uncompressed static bytes:',bytes);
