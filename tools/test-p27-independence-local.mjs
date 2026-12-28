import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const atlas=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=atlas.slice(atlas.indexOf('const p27stats='),atlas.indexOf('function saveDraft514()'));
test('actual p27 code guards verified family, image readiness, exact row set, document changes, token, queued stale events, reveal races, reload and exposures',()=>{
 const fn=new Function("ctx","tasks","map","frame",`let {session602,student603,students603,screen,role,subject,kind,part,page,year,loaded603}=ctx;let readerDone={},readerDraft58={};const document={getElementById:id=>id==='canonical-frame58'?frame:null,addEventListener:()=>{}};const localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};function rows512(){return tasks}function readerKey(i){return 'task:'+i}function pageKey512(){return 'page27'}function parentAllowed605(){return true}
${code}return {p27update,p27bridge,record:i=>p27read(p27task(i)?.key),setChild:id=>{student603={id}},legacy:i=>readerDone[readerKey(i)]=true,replaceScope:o=>frame.dataset.p27scope=JSON.stringify(o),scope:p27scope,valid:p27sameReady,probe:()=>p27probeReady(frame),changeOwner:u=>{session602={user:{id:u}}},setLoaded:u=>loaded603=u};`);
 const eq=(a,b)=>assert.equal(a,b);
 const tasks=['1a','1b','2','3a','3b','4-star'].map(x=>['peterson-workbook-2-027-1-'+x]);
 const scope={family:'A',child:'x'};let state={session602:{user:{id:'A'}},loaded603:'A',student603:{id:'x'},students603:[{id:'x'},{id:'y'}],screen:'sheet',role:'child',subject:'Математика',kind:'Рабочая тетрадь',part:2,page:27,year:2026};let map=new Map(),loaded=false;
 let docNo=0;
 const mkDoc=()=>{const token='12345678-1234-4abc-8abc-'+String(++docNo).padStart(12,'0');return {token,pressed:'false',sticky:'0',querySelector(q){if(q.startsWith('#p27-written-page'))return {getAttribute:k=>k==='data-p27-pilot-token'?this.token:this.sticky};if(q.startsWith('button'))return {getAttribute:()=>this.pressed};return {complete:loaded,naturalWidth:loaded?540:0}}}};
 let frame={dataset:{p27scope:JSON.stringify(scope),bus27:'1',key:'page27'},isConnected:true,contentDocument:mkDoc(),style:{visibility:'visible'},closest:()=>({classList:{contains:()=>loaded}})};
 const a=fn(state,tasks,map,frame),msg={type:'kuboschet:workbook-pilot-ready',part:2,page:27,year:'2026',token:frame.contentDocument.token};
 a.legacy(1);a.p27bridge(frame,msg);eq(a.valid(),false);eq(a.record(0),null);loaded=true;a.probe();eq(a.valid(),true);
 a.p27update(0,'wrong');a.p27update(0,'correct');eq(a.record(0).state.first,'independent');a.p27update(1,'correct');eq(a.record(1).state.first,'unknown');a.p27update(2,'hint');a.p27update(2,'correct');eq(a.record(2).state.first,'assisted');
 a.p27bridge(frame,{...msg,type:'kuboschet:workbook-reveal'});a.p27update(3,'correct');eq(a.record(3).state.first,'after-example');eq(a.record(0).state.first,'independent');
 a.changeOwner('B');eq(a.scope(),null);a.changeOwner('A');a.setChild('y');a.p27bridge(frame,msg);eq(a.valid(),false);eq(a.record(0),null);a.replaceScope(a.scope());a.p27bridge(frame,msg);eq(a.valid(),true);eq(a.record(0).state.first,null);
 frame.contentDocument=mkDoc();eq(a.valid(),false);a.p27bridge(frame,msg);eq(a.valid(),false);const msg2={...msg,token:frame.contentDocument.token};a.p27bridge(frame,msg2);eq(a.valid(),true);a.p27update(0,'correct');eq(a.record(0).state.first,'unknown');
 a.p27bridge(frame,{...msg,type:'kuboschet:workbook-reveal'});eq(a.record(4).state.shown,false);frame.contentDocument.pressed='true';a.p27update(4,'correct');eq(a.record(4).state.first,'after-example');frame.contentDocument.pressed='false';frame.contentDocument.sticky='1';a.p27update(5,'correct');eq(a.record(5).state.first,'after-example');a.setChild('x');eq(a.record(3).state.first,'after-example');const b=fn(state,tasks,map,frame);eq(b.record(3).state.first,'after-example');
 const bad=tasks.pop();eq(a.record(0),null);tasks.push(bad);
});
