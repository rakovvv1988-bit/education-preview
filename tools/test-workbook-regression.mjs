// Run from the portal checkout: node --test tools/test-workbook-regression.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {writtenProductsModel} from '../materials/peterson/components/written-products.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');

test('Peterson leaf mounts before solution cards, selects an exercise inline, and falls back on load failure',()=>{
 const start=html.indexOf('function fallback621('),end=html.indexOf('function sheetView58()',start);
 assert.ok(start>=0&&end>start,'No approved virtual leaf entry point');
 assert.match(html.slice(end),/canonicalWorkbookLeaf58\(data\)\s*\+\s*content/);
 const classes=new Set(), paper={classList:{contains:k=>classes.has(k),add:(...ks)=>ks.forEach(k=>classes.add(k)),remove:(...ks)=>ks.forEach(k=>classes.delete(k))}};
 const frame={contentWindow:{},isConnected:true,dataset:{key:'fixture'},style:{},closest:()=>paper,parentElement:{remove:()=>{frame.isConnected=false}}};
 let timer=null;
 let listener, opened=[];
 const ctx={subject:'Математика',kind:'Рабочая тетрадь',part:2,page:25,year:2026,skin:'apple',screen:'sheet',URLSearchParams,esc:String,pageKey512:()=> 'fixture',
  timer621:0,navigator:{connection:{saveData:true}},setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=null},location:{origin:'https://test.invalid'},document:{getElementById:()=>frame},window:{addEventListener:(type,fn)=>{if(type==='message') listener=fn}},
  rows512:()=>[['25-2.3','2.3']],pageData58:()=>({items:[{num:'2.3'}]}),toggle58:(...args)=>opened.push(args)};
 vm.runInNewContext(html.slice(start,end),ctx);
 for(const [year,page,source] of [[2026,25,'catalog'],[2025,10,'reference2025']]){
  Object.assign(ctx,{year,page}); const leaf=ctx.canonicalWorkbookLeaf58({source,items:[{}]});
  assert.match(leaf,/class="wait621" role="status"/);assert.match(leaf,/visibility:hidden/);
  const u=new URL(leaf.match(/<iframe[^>]+src="([^"]+)"/)[1],ctx.location.origin);
  assert.equal(u.pathname,'/math-game/peterson/virtual-workbook.html');
  for(const [k,v] of Object.entries({part:2,year,page,embed:1}))assert.equal(u.searchParams.get(k),String(v));
 }
 Object.assign(ctx,{year:2026,page:25});
 const send=data=>listener({data,origin:ctx.location.origin,source:frame.contentWindow});
 ctx.watch621();assert.ok(classes.has('pending621'));assert.equal(typeof timer,'function');
 send({type:'kuboschet:workbook-height',height:1});assert.ok(classes.has('pending621'));
 send({type:'kuboschet:workbook-height',height:819});assert.equal(timer,null);assert.ok(!classes.has('pending621'));assert.equal(frame.style.visibility,'visible'); assert.ok(classes.has('canonical-ready58'));
 const task={type:'kuboschet:workbook-task',part:2,page:25,year:'2026',id:'25-2.3',exercise:'2.3'};
 send({...task,page:10}); assert.deepEqual(opened,[]);
 send(task); assert.deepEqual(opened,[[0,true,true]]);
 send({type:'kuboschet:workbook-error'});assert.equal(classes.has('canonical-ready58'),false);assert.equal(frame.isConnected,false);
});
test('written arithmetic keeps decimal place, school cancellation and original-scale remainders',()=>{
 const rows=writtenProductsModel(['56−12','22+12','590700×9','7880000:500','58000:700'],[44,34,5316300,15760,{quotient:82,remainder:600}]);
 assert.ok(rows);assert.deepEqual(rows.map(m=>m.op),['-','+','*','/','/']);
 assert.equal(rows[2].appendZeros,2);assert.equal(rows[3].cancelZeros,2);
 assert.equal(rows[4].cancelZeros,0); assert.equal(rows[4].plan.result.remainder,600);
 assert.equal(writtenProductsModel(['58000:700'],[82]),null);
 assert.equal(writtenProductsModel(['58000:700'],[{quotient:82,remainder:6}]),null);
});

test('The illustrated bus page keeps both source years and never falls back to a generic list',()=>{
 const start=html.indexOf('function fallback621('),end=html.indexOf('function sheetView58()',start);
 const classes=new Set(),paper={classList:{contains:k=>classes.has(k),add:(...ks)=>ks.forEach(k=>classes.add(k)),remove:(...ks)=>ks.forEach(k=>classes.delete(k))}};
 let timer,listener,clock=0,bus=null,opened=[],retry=null;
 const note={textContent:'',append(el){retry=el}};
 const frame={contentWindow:{},isConnected:true,dataset:{key:'fixture',bus27:'1'},style:{},closest:()=>paper,parentElement:{querySelector:()=>note,remove:()=>{frame.isConnected=false}},contentDocument:{querySelector:q=>q.includes('p27-bus')?bus:null,body:{scrollHeight:925},documentElement:{scrollHeight:925}}};
 const tail=['1a','1b','2','3a','3b','4-star'],nums=['1а','1б','2','3а','3б','4*'];
 let rows,ctx={role:'child',p27scope:()=>null,p27probeReady:()=>{},p27bridge:()=>{},subject:'Математика',kind:'Рабочая тетрадь',part:2,page:27,year:2025,skin:'apple',screen:'sheet',URLSearchParams,URL,esc:String,pageKey512:()=> 'fixture',
  Date:{now:()=>clock},timer621:0,navigator:{connection:{saveData:true}},setTimeout:fn=>{timer=fn;return 1},clearTimeout:()=>{timer=null},location:{origin:'https://test.invalid'},document:{getElementById:()=>frame,createElement:()=>({})},window:{addEventListener:(type,fn)=>{if(type==='message')listener=fn}},
  rows512:()=>rows,pageData58:()=>({items:rows.map(r=>({num:r[1]}))}),toggle58:(...args)=>opened.push(args)};
 vm.runInNewContext(html.slice(start,end),ctx);
 const send=(data,origin=ctx.location.origin,source=frame.contentWindow)=>listener({data,origin,source});
 for(const [year,source] of [[2025,'reference2025'],[2026,'catalog']]){
  Object.assign(ctx,{year});const leaf=ctx.canonicalWorkbookLeaf58({source,items:[{}]});
  assert.match(leaf,/data-bus27="1"/);const u=new URL(leaf.match(/<iframe[^>]+src="([^"]+)"/)[1],ctx.location.origin);
  for(const [k,v] of Object.entries({part:2,page:27,year,embed:1,paperGrid:'squared',paperInk:'pen'}))assert.equal(u.searchParams.get(k),String(v));assert.equal(u.searchParams.has('pilot'),false);
  rows=tail.map((suffix,i)=>[(year===2025?'peterson-ref2025':'peterson')+'-workbook-2-027-1-'+suffix,(year===2025?'1.':'')+nums[i]]);
  frame.src=u.href;frame.isConnected=true;classes.clear();bus=null;retry=null;opened=[];
  ctx.watch621();assert.ok(classes.has('pending621'));
  send({type:'kuboschet:workbook-height',height:925});assert.ok(classes.has('pending621'),'unexpected generic leaf accepted');
  clock+=12001;timer();assert.ok(frame.isConnected);assert.ok(classes.has('pending621'));assert.equal(retry.textContent,'Повторить загрузку');
  retry.onclick();assert.equal(new URL(frame.src).searchParams.get('year'),String(year));assert.ok(new URL(frame.src).searchParams.has('retry'));
  bus={complete:true,naturalWidth:540};timer();assert.equal(frame.style.height,'925px');assert.ok(classes.has('canonical-ready58'));assert.ok(!classes.has('pending621'));
  for(const [i,[id,exercise]] of rows.entries()){
   const data={type:'kuboschet:workbook-task',part:2,page:27,year:String(year),id,exercise};
   send({...data,year:String(year===2025?2026:2025)});send(data,'https://foreign.invalid');send({...data,id:'wrong'});assert.equal(opened.length,i);
   send(data);assert.deepEqual(opened[i],[i,true,true]);
  }
 }
 Object.assign(ctx,{page:27,year:2025,p27scope:()=>({family:'F',child:'C'})});const piloted=ctx.canonicalWorkbookLeaf58({source:'reference2025',items:[{}]});assert.match(piloted,/pilot=p27/);
 Object.assign(ctx,{page:28,year:2025});assert.match(ctx.canonicalWorkbookLeaf58({source:'reference2025',items:[{}]}),/data-bus27="0"/);
 frame.dataset.bus27='0';ctx.fallback621(frame);assert.equal(frame.isConnected,false);
});
