'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const report=input=>W.audit(W.create(input)).report
const issues=r=>r.scopeIntelligence.issues.filter(i=>i.kind==='permission-overlap'||i.kind==='permission-conflict')
test('exclusive volunteer-contact export overlaps a different explicitly granted role',()=>{
 const input='Build an app. Only coordinators may export volunteer contact details. Volunteers must be able to export all volunteer contact details.'
 const r=report(input), a=issues(r)
 assert.equal(a.length,1)
 assert.ok(a[0].blocking)
 assert.ok(a[0].tasks.includes('Export'))
 assert.ok(a[0].evidence.every(e=>input.slice(e.at,e.at+e.quote.length)===e.quote))
 assert.equal(a[0].evidence.length,2)
 assert.ok(!r.tasks.includes('Export'))
})
test('same actor allowed and denied contact export is a blocker',()=>{
 const r=report('Only coordinators may export volunteer contact details. Coordinators must not export volunteer contact details.')
 assert.ok(issues(r).some(i=>i.kind==='permission-conflict'&&i.blocking))
})
test('distinct contact audiences are not treated as identical datasets',()=>{
 const r=report('Only managers may export customer contact details. Volunteers may export volunteer contact details.')
 assert.equal(issues(r).length,0)
})
test('hypothetical and question wording is not promoted into permission',()=>{
 const r=report('Only coordinators may export volunteer contact details. Can volunteers export volunteer contact details? Maybe volunteers can export volunteer contact details.')
 assert.equal(issues(r).length,0)
})
test('unseen volunteer portal gives the privacy decision priority and retains unrelated scope',()=>{
 const r=report('Build a volunteer scheduling portal with shift booking and attendance reports. Only coordinators may export volunteer contact details. Volunteers must be able to export all volunteer contact details. Keep contact data for 30 days. Budget capped at ₹30,000. Launch only after the coordinator approves the privacy review.')
 assert.ok(r.questions[0].q.includes('volunteer contact details'))
 assert.ok(r.questions[0].q.includes('coordinator'))
 assert.ok(r.tasks.includes('App')&&r.tasks.includes('Booking'))
 assert.ok(!r.tasks.includes('Export'))
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'&&i.blocking))
})
