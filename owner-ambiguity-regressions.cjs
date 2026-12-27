'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),assess=require('./dist/readiness.js')
for(const [second,expected] of [['Website owner: Bob','open'],['Website owner: alice','pass'],['Dashboard owner: Bob','pass']])test('explicit owner assignment: '+second,()=>{
 const lines=['Build a website','Website owner: Alice',second],source=lines.join('\n')
 const facts=[{id:'Website',kind:'Required',quote:lines[0],at:0}]
 const item=assess(source,{tasks:['Website'],facts}).items[0]
 assert.equal(item.checks.find(x=>x.id==='owner').state,expected)
})
