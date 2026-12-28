'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const review = require('./dist/integrated-review.js')
for (const [first, second, blocked] of [
 ['achieve at least 95% uptime', 'achieve under 90% uptime', true],
 ['achieve at least 99.95% uptime', 'achieve under 99.95% uptime', true],
 ['achieve at least 95% uptime', 'achieve at most 95% uptime', false],
 ['achieve at least 95% uptime', 'achieve under 90% coverage', false],
 ['display at least 900 pixels', 'display under 900 px', true],
 ['display over 1 px', 'display at most 1 pixel', true],
 ['display at least 900 px', 'display at most 901 pixels', false],
 ['display at least 900 px', 'display under 900 pages', false]
]) test(first+' / '+second, () => {
 const source = ['Build a website', ...[first,second].map(s=>'Website acceptance: '+s)].join('\n')
 const result = review(source)
 const check = result.readiness.items.find(i=>i.id==='Website').checks.find(c=>c.id==='criteria')
 assert.equal(check.state, blocked ? 'blocked' : 'pass')
 if (blocked) {
  assert.equal(check.conflictEvidence.length,2)
  for (const e of check.conflictEvidence) assert.equal(source.slice(e.at,e.at+e.quote.length),e.quote)
  assert.ok(result.questions.some(q=>q.decision?.check==='criteria' && q.decision.task==='Website'))
 }
})
