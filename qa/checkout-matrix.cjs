'use strict'
// Synthetic metamorphic checks. No requests or credentials leave this process.
const assert = require('node:assert/strict')
const W = require('../dist/workflow.js')
const tasks = { Checkout: 'Payments', Search: 'Search', Export: 'Export', Booking: 'Booking', Dashboard: 'Dashboard' }
const prerequisites = { login: 'Login', notifications: 'Notifications', chat: 'Chat' }
let blocked = 0
let controls = 0
for (const [label, task] of Object.entries(tasks)) {
  for (const [name, id] of Object.entries(prerequisites)) {
    const start = 'Add ' + label.toLowerCase() + '. '
    const end = '. Include a contact form.'
    for (const exclude of ['Do not include ' + name, name + ' must not be included', name + ' is excluded']) {
      // Excluding a feature in isolation must not stop independent work.
      const control = start + exclude + end
      const baseline = W.audit(W.create(control)).report
      assert.ok(baseline.tasks.includes(task) && baseline.tasks.includes('Contact form'), control)
      assert.ok(!baseline.tasks.includes(id), control)
      controls++
      for (const separator of ['. ', ', but ', ' but ']) {
        const input = start + label + ' requires ' + name + separator + exclude + end
        const report = W.audit(W.create(input)).report
        assert.ok(!report.tasks.includes(task) && !report.tasks.includes(id), input)
        assert.ok(report.tasks.includes('Contact form'), input)
        assert.ok(report.facts.some(f => f.id === id && f.kind === 'Excluded'), input)
        assert.ok(report.scopeIntelligence.blockedTasks.includes(task), input)
        assert.ok(report.acceptanceReadiness.items.some(i => i.id === task && i.status === 'blocked'), input)
        const issue = report.scopeIntelligence.issues.find(i => i.kind === 'blocked-prerequisite' && i.tasks.includes(task))
        assert.ok(issue && issue.evidence.length >= 2, input)
        for (const e of issue.evidence) assert.equal(input.slice(e.at, e.at + e.quote.length), e.quote, input)
        blocked++
      }
    }
  }
}
assert.equal(blocked, 135)
assert.equal(controls, 45)
console.log('PASS', blocked, 'blocked dependency variants and', controls, 'independent controls')
