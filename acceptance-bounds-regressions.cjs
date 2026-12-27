'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),assess=require('./dist/readiness.js')
for(const [a,b,expected] of [
 ['at least 10 pages','at most 5 pages','blocked'],
 ['at least 5 pages','at most 10 pages','pass'],
 ['exactly 5 pages','at least 6 pages','blocked'],
 ['at most 5 pages','at least 5 pages','pass'],
 ['exactly 5 pages','exactly 3 pages','blocked'],
 ['at least 10 pages','at most 5 rows','pass']
])test('acceptance bounds: '+a+' / '+b,()=>{
 const lines=['Build a website','Website acceptance: include '+a,'Website acceptance: include '+b]
 const source=lines.join('\n')
 const facts=lines.map((quote,i)=>({id:i?'Acceptance':'Website',kind:i?'Constraint':'Required',quote,at:source.indexOf(quote)}))
 const item=assess(source,{tasks:['Website'],facts}).items[0]
 assert.equal(item.checks.find(x=>x.id==='criteria').state,expected)
})
