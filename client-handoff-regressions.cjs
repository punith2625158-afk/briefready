'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const D=require('./dist/drafts.js')
const handoff='Client review requested: Please confirm the scope and exclusions and resolve any open decisions. This draft does not establish client approval.'
function report(open=true){
 return {tasks:['Website'],facts:[{id:'Website',kind:'Required',quote:'website',at:6},{id:'Payments',kind:'Excluded',quote:'no payments',at:15}],gaps:open?['Content owner']:[],questions:open?[{id:'Content owner',q:'Who supplies content?',w:4}]:[]}
}
test('generated brief requests client confirmation without claiming approval',()=>{
 for(const open of [true,false]){
  const drafts=D.make(report(open))
  assert.equal(drafts[1].split('\n').filter(line=>line===handoff).length,1)
  assert.ok(drafts[1].startsWith('Confirmed requirements\n- Build the website\n\n'+handoff))
  assert.ok(drafts[1].includes('Exclusions\n- Payments — “no payments”'))
  for(const i of [0,2,3])assert.ok(!drafts[i].includes(handoff))
  assert.equal(D.section(1,drafts[1],drafts[1]),drafts[1])
  assert.equal(D.full('Build website; no payments.',drafts,drafts).split('\n').filter(line=>line===handoff).length,1)
 }
})
test('handoff remains editable and changed wording is marked for client confirmation',()=>{
 const originals=D.make(report())
 const drafts=[...originals]
 drafts[1]=drafts[1].replace(handoff,'Please confirm the scope in writing.')
 const exported=D.full('Build website; no payments.',drafts,originals)
 assert.ok(!exported.includes(handoff))
 assert.ok(exported.includes('User edit · To be confirmed · Please confirm the scope in writing.'))
 assert.ok(exported.startsWith('Original request\nBuild website; no payments.'))
})
