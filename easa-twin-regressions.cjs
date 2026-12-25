'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {replay}=require('./dist/easa-twin.js'),{compile}=require('./dist/easa-ir.js');
const sources={s:'Allow export. Deny export. Publish report.'};
const a={id:'a',actor:'admin',action:'export',object:'report',polarity:'SUPPORT',modality:'UNCONDITIONAL',sourceId:'s',start:0,end:13,quote:'Allow export.'};
const b={...a,id:'b',polarity:'OPPOSE',start:14,end:26,quote:'Deny export.'};
const c={...a,id:'c',action:'publish',start:27,end:42,quote:'Publish report.'};
const records=[a,b,c],ids=compile(records,sources),edges=[{task:ids[2].requirementId,requires:ids[0].requirementId,type:'REQUIRES'}];
const event={id:'e1',type:'WITHDRAW',target:'b',reason:'Client confirmed export',confirmedByHuman:true};
const project=events=>replay(records,sources,edges,events);
const publish=r=>r.impact.find(x=>x.id===ids[2].requirementId);
test('decision resolves conflict and downstream blocker',()=>{
 assert.equal(publish(project([])).prerequisitesSatisfied,false);
 assert.equal(publish(project([event])).prerequisitesSatisfied,true);
});
test('restoration reverses impact',()=>{
 const r=project([event,{...event,id:'e2',type:'RESTORE'}]);
 assert.deepEqual(r.beliefs,project([]).beliefs);
 assert.deepEqual(r.impact,project([]).impact);
 assert.equal(r.history.length,2);
});
test('replay deterministic and immutable',()=>{
 const r=project([event]);assert.deepEqual(r,project([event]));
 assert.throws(()=>r.history.push(event));assert.equal(records.length,3);
});
test('reject unauthorized or invalid decisions',()=>{
 for(const patch of [{confirmedByHuman:false},{target:'missing'},{reason:''},{type:'RESTORE'}])assert.throws(()=>project([{...event,...patch}]));
 assert.throws(()=>project([event,event]));
});
test('new assertions preserve provenance',()=>{
 const e={id:'e3',type:'ASSERT',reason:'New decision',confirmedByHuman:true,assertion:{...a,id:'d'}};
 assert.equal(project([e]).assertions.length,4);
 assert.throws(()=>project([{...e,assertion:{...e.assertion,quote:'fake'}}]));
});
