'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {compile}=require('./dist/easa-ir.js');
const {evaluate}=require('./dist/easa-evidence.js');
const a={id:'a',actor:'Admin',action:'Export',object:'Report',scope:'internal',polarity:'SUPPORT',modality:'UNCONDITIONAL',sourceId:'s',start:0,end:13,quote:'Allow export.'};
const s={s:'Allow export. Deny export.'};
test('identity survives offsets and normalization',()=>{
 const x=compile([a],s)[0],y=compile([{...a,actor:' ADMIN ',start:2,end:15}],{s:'  '+s.s})[0];
 assert.equal(x.requirementId,y.requirementId);assert.equal(x.revision,y.revision);
});
test('scope isolates opposing assertions',()=>{
 const b={...a,id:'b',polarity:'OPPOSE',start:14,end:26,quote:'Deny export.'};
 assert.equal(evaluate(compile([a,b],s),s)[0].value,'CONTRADICTORY');
 assert.equal(evaluate(compile([a,{...b,scope:'external'}],s),s).length,2);
});
test('condition changes revision without changing identity',()=>{
 const x=compile([a],s)[0],y=compile([{...a,modality:'CONDITIONAL',condition:'Approval granted'}],s)[0];
 assert.equal(x.requirementId,y.requirementId);assert.notEqual(x.revision,y.revision);
 assert.equal(evaluate([y],s)[0].value,'UNKNOWN');
});
test('reject invalid provenance, missing condition and duplicate IDs',()=>{
 for(const p of [{quote:'invented'},{modality:'CONDITIONAL'},{actor:''},{condition:'approval'}])assert.throws(()=>compile([{...a,...p}],s));
 assert.throws(()=>compile([a,a],s));
});
test('tuple identities do not collide on delimiters',()=>{
 const x=compile([{...a,actor:'a|b',action:'c'}],s)[0],y=compile([{...a,actor:'a',action:'b|c'}],s)[0];
 assert.notEqual(x.requirementId,y.requirementId);
});
