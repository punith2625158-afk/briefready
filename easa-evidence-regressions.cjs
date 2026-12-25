'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {evaluate,VALUES}=require('./dist/easa-evidence.js');
const sources={s:'Allow export. Deny export.'};
const a={id:'a',requirementId:'export',sourceId:'s',start:0,end:13,quote:'Allow export.',polarity:'SUPPORT',modality:'UNCONDITIONAL'};
const b={id:'b',requirementId:'export',sourceId:'s',start:14,end:26,quote:'Deny export.',polarity:'OPPOSE',modality:'UNCONDITIONAL'};
test('four evidence states',()=>{
 assert.equal(evaluate([a],sources)[0].value,VALUES.SUPPORTED);
 assert.equal(evaluate([b],sources)[0].value,VALUES.REJECTED);
 assert.equal(evaluate([a,b],sources)[0].value,VALUES.CONTRADICTORY);
 assert.equal(evaluate([a],sources,['a'])[0].value,VALUES.UNKNOWN);
});
test('conditional and uncertain assertions do not confirm',()=>{
 for(const modality of ['CONDITIONAL','UNCERTAIN']){
 const r=evaluate([{...a,modality}],sources)[0];
 assert.equal(r.value,VALUES.UNKNOWN);assert.deepEqual(r.pending,['a']);
 }
});
test('withdrawal preserves independent evidence',()=>{
 const c={...a,id:'c'};
 assert.equal(evaluate([a,b,c],sources,['a','b'])[0].value,VALUES.SUPPORTED);
});
test('contradictions remain localized',()=>{
 const r=evaluate([a,b,{...a,id:'c',requirementId:'other'}],sources);
 assert.equal(r[0].value,VALUES.CONTRADICTORY);assert.equal(r[1].value,VALUES.SUPPORTED);
});
test('permutation invariance and immutability',()=>{
 const r=evaluate([a,b],sources);
 assert.deepEqual(r,evaluate([b,a],sources));
 assert.throws(()=>r[0].support.push('fake'),TypeError);
 assert.equal(a.polarity,'SUPPORT');
});
test('reject malformed evidence and unknown withdrawal',()=>{
 for(const patch of [{start:1},{end:99},{quote:'fabricated'},{sourceId:'toString'},{modality:'invalid'},{polarity:'invalid'}]) assert.throws(()=>evaluate([{...a,...patch}],sources));
 assert.throws(()=>evaluate([a,a],sources));
 assert.throws(()=>evaluate([a],sources,['missing']));
});
