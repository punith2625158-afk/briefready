'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const report=input=>W.audit(W.create(input)).report
test('conditional login exception preserves app scope',()=>{
 const r=report('The mobile App must include secure Login by default, except if external single sign-on fails during final staging.')
 assert.ok(r.tasks.includes('App'))
 assert.ok(r.facts.some(f=>f.id==='Login'&&f.kind==='Unclear'))
 assert.ok(!r.facts.some(f=>f.id==='Login'&&f.kind==='Excluded'))
})
test('declared report generation and separate notifications both retained',()=>{
 const r=report('The client requires a dedicated Report generation module for internal analytics, alongside a completely separate Notification service for weekly alerts.')
 assert.ok(r.tasks.includes('Report'))
 assert.ok(r.tasks.includes('Notifications'))
})
