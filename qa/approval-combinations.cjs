'use strict'
// Generated interaction checks. Keep this separate from the individual
// regression counts so repeated phrases are not counted as independent briefs.
const assert=require('node:assert/strict')
const workflow=require('../dist/workflow.js')
const drafts=require('../dist/drafts.js')
let cases=0,references=0

function check(actor,form,signed,legal,security,reverse){
  const clauses=[
    'Build a website.',
    'Add a '+form+' form.',
    'Add CSV export.',
    'Do not start development until the '+actor+' signs off on the scope.',
    'Export is allowed only if legal and security approve.'
  ]
  if(signed)clauses.push('The '+actor+' has signed off on the scope.')
  if(legal)clauses.push('Legal has approved export.')
  if(security)clauses.push('Security has approved export.')
  if(reverse)clauses.reverse()

  const source=clauses.join(' ')
  const {report}=workflow.audit(workflow.create(source))
  const actions=drafts.makeCompact(report)[2].split('\n').filter(line=>line.startsWith('[ ]'))
  const canExport=signed&&legal&&security
  assert.equal(report.tasks.includes('Website'),signed,source)
  assert.equal(report.tasks.includes('Booking'),signed,source)
  assert.equal(report.tasks.includes('Contact form'),false,source)
  assert.equal(report.tasks.includes('Export'),canExport,source)
  assert.equal(actions.some(line=>/export/i.test(line)),canExport,source)
  if(!signed)assert.deepEqual(actions,[],source)
  for(const issue of report.scopeIntelligence.issues){
    assert.ok(issue.evidence.length,source)
    for(const {at,quote} of issue.evidence){
      assert.equal(source.slice(at,at+quote.length),quote,source)
      references++
    }
  }
  cases++
}

const states=[false,true]
for(const actor of ['client','project manager'])
  for(const form of ['booking','appointment','reservation'])
    for(const signed of states)
      for(const legal of states)
        for(const security of states)
          for(const reverse of states)
            check(actor,form,signed,legal,security,reverse)
assert.equal(cases,96)
console.log('Passed '+cases+' generated combinations, '+references+' exact issue references.')
