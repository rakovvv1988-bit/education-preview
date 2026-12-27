import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const between=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)};
test('Moro selector offers plain page numbers, retaining honest edition availability',()=>{
 const code=between('function moroLibrary57()','function mountMoro58');
 const get=new Function('moro57','moroState57','loadMoro57','moroLimit57','moroWorkbookMap57','cover57','esc',code+'return moroLibrary57()');
 const html=get({kind:'Учебник',year:'ref',part:2,page:15},()=>({data:new Map([[15,26]]),meta:{1:{kind:'intro'}}}),()=>{},()=>112,()=>'',()=>'',s=>s);
 const buttons=[...html.matchAll(/<button class="lib57page" aria-label="Страница (\d+)" onclick="moroPage57\((\d+)\)"><b>(\d+)<\/b><\/button>/g)];
 assert.equal(buttons.length,112);assert.ok(buttons.every((m,i)=>m.slice(1).every(n=>Number(n)===i+1)));
 assert.ok(!/Справочная версия|справочная версия|Разборов:|empty512/.test(html));
 assert.match(html,/Точный ISBN не установлен/);assert.match(html,/Полнота страниц не подтверждена/);
});
test('unverified workbook map does not manufacture active pages',()=>{
 const code=between('function moroWorkbookMap57','let moro57=');
 const get=new Function('moroMetaCoverage57','moroExactMeta57','m',code+'return moroWorkbookMap57(m)');
 const html=get({workbookIndex:{exactEditionVerified:false,start:3,end:79,count:77}},()=>({isbn:'example'}),{kind:'Рабочая тетрадь'});
 assert.equal([...html.matchAll(/role="listitem"/g)].length,77);assert.ok(!/onclick|<button|Нет материалов|Справочный/.test(html));assert.match(html,/Нумерация не сверена/);
});
