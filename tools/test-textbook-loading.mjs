import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const moduleSource=readFileSync(new URL('../materials/textbook-peterson.mjs',import.meta.url),'utf8');
const html=readFileSync(new URL('../materials/textbook-peterson.html',import.meta.url),'utf8');
const start=moduleSource.indexOf('export const editions');
const end=moduleSource.indexOf('const page4Artwork',start);
assert.ok(start>=0&&end>start,'Selection code should precede page modules');
const selection=moduleSource.slice(start,end).replace(/^export /gm,'');
const readSelection=new Function('globalThis',selection+'return {part:embeddedPart609,page:embeddedPage609};');
const cases=[
 ['?year=2022&part=2&page=87',2,87],
 ['?year=2022&part=3&page=20&embed=1',3,20],
 ['?year=2022&part=1',1,0],
 ['?year=2024&part=2&page=87',4,87],
 ['?part=2&part=3&page=8',1,8],
 ['?year=2022&part=2&page=99',2,0],
 ['?year=2022&part=2&page=87&page=80',2,0],
 ['',1,0]
];
const imports=Array.from(moduleSource.matchAll(/embeddedPart609===0\|\|\(embeddedPart609===(\d+)&&embeddedPage609===(\d+)\)\?await import\(/g),m=>[Number(m[1]),Number(m[2])]);
assert.ok(imports.length>250,'Expected gated lesson imports');
for(const [search,part,page] of cases){
 assert.deepEqual(readSelection({location:{search},document:{}}),{part,page},search);
 const chosen=imports.filter(([p,n])=>p===part&&n===page);
 if(part===2&&page===87)assert.equal(chosen.length,1,'p87 should import only the requested lesson');
 if(part===4||page===0)assert.equal(chosen.length,0,'Overview/2024 should skip unneeded dynamic 2022 imports');
}
assert.equal(readSelection({}).part,0,'Offline module graph stays complete');
assert.match(html,/\.peterson-page-picker\{[^}]*display:grid[^}]*repeat\(auto-fill,minmax\(min\(44px,100%\),1fr\)\)[^}]*max-inline-size:100%/);
assert.match(html,/\.peterson-page-picker \.portal-button\{[^}]*min-block-size:44px/);
assert.match(html,/\.peterson-page-picker \.portal-button\[aria-current=page\]\{[^}]*outline:/);
assert.match(html,/\.peterson-page-picker \.portal-button:focus-visible\{[^}]*outline:/);
assert.match(html,/<main id="edition-root"><p class="peterson-loading" role="status">/);
assert.match(html,/catch\{document\.documentElement\.dataset\.loaded="error"/);
assert.match(html,/textbook-peterson\.mjs\?v=20261228-neutral-art-fast/);
console.log('Textbook selection, lazy imports and responsive standalone sheet: OK');
