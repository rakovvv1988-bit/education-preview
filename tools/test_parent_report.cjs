/* Deterministic offline regression of the family report; synthetic data only. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../parent-beta.js'),'utf8');
const summarize=vm.runInNewContext(source+'\nfamilyReport.summarize;');
const now=+new Date(2026,11,24,12),day=864e5;
const row=(fields={})=>({op:'−',date:now,count:10,correct:6,skipped:1,...fields});
test('known wrong, skipped and legacy unknown remain distinct',()=>{
 const r=summarize([row(),row({op:'+',skipped:undefined})],now);assert.equal(r.total.wrong,3);assert.equal(r.total.skip,1);assert.equal(r.total.unknown,4);assert.equal(r.total.correct,12);assert.equal(r.weak.op,'−');
});
test('seven local calendar days; awards retain valid older sessions',()=>{
 const r=summarize([row({date:now-7*day,correct:10,skipped:0}),row({date:now-6*day}),row({date:now+1})],now);assert.equal(r.all.length,2);assert.equal(r.week.length,1);assert.equal(r.awards[2][2],true);
});
test('empty profiles and invalid attempts never produce invented metrics',()=>{
 for(const bad of [null,[],[row({date:0}),row({op:'*'}),row({count:0}),row({correct:11})]]){
 const r=summarize(bad,now);assert.equal(r.total.count,0);assert.equal(r.weak,undefined);assert.equal(r.awards.some(a=>a[2]),false);}
});
