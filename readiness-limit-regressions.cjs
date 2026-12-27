'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),assess=require('./dist/readiness.js')
test('readiness does not silently omit deliverables above its cap',()=>{
 const tasks=Array.from({length:121},(_,i)=>'Custom task '+i)
 const source=tasks.join('\n')
 const facts=tasks.map(id=>({id,kind:'Required',quote:id,at:source.indexOf(id)}))
 const r=assess(source,{tasks,facts})
 assert.equal(r.summary.reviewLimited,true)
 assert.equal(r.summary.percent,null)
 assert.equal(r.items.length,0)
})
test('readiness does not report a partial score above the evidence cap',()=>{
 const source='Build a website',fact={id:'Website',kind:'Required',quote:source,at:0}
 const r=assess(source,{tasks:['Website'],facts:Array(6001).fill(fact)})
 assert.equal(r.summary.reviewLimited,true)
 assert.equal(r.summary.percent,null)
})
