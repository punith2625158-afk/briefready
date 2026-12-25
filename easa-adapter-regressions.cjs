'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {adapt}=require('./dist/easa-adapter.js');
const {evaluate}=require('./dist/easa-evidence.js');
const source='Allow export. Deny export.';
const facts=[{id:'Export',kind:'Required',quote:'Allow export.',at:0,field:'admin'},{id:'Export',kind:'Excluded',quote:'Deny export.',at:14,field:'admin'}];
test('preserve observations without unsupported semantic confirmation',()=>{
 const r=adapt({facts},source);
 assert.equal(r.observations.length,2);
 assert.equal(r.observations[1].legacyKind,'Excluded');
 assert.equal(r.assertions[0].actor,'unspecified');
 assert.equal(evaluate(r.assertions,{request:source})[0].value,'UNKNOWN');
});
test('scope remains separate',()=>{
 const r=adapt({facts:[facts[0],{...facts[1],field:'visitor'}]},source);
 assert.notEqual(r.assertions[0].requirementId,r.assertions[1].requirementId);
});
test('reject fabricated evidence',()=>{
 assert.throws(()=>adapt({facts:[{...facts[0],at:1}]},source));
});
test('empty reports are valid and immutable',()=>{
 const r=adapt({facts:[]},'');
 assert.deepEqual(r.assertions,[]);
 assert.throws(()=>r.observations.push({}));
});
