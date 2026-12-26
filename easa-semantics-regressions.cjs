'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const c=require('./dist/clarifications'),drafts=require('./dist/drafts'),states=require('./dist/requirement-state')
const inspect=(text,log=[],held=[])=>c.project(text,new Set(held),log)
const answer=(r,id,action,reason='Confirmed in the client review')=>c.decision(r,r.questions.find(q=>q.id===id),action,reason)
const verify=(s,r)=>{
 for(const f of [...r.facts,...r.delivery.tests,...r.semanticGraph.edges])
  assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote)
}
test('role, polarity, format and sentence-order matrix with exact provenance',()=>{
 let n=0
 for(const actor of ['Managers','Interns','Auditors','Analysts']){
  for(const other of ['Managers','Interns','Auditors','Analysts']){
   for(const ext of ['CSV','PDF','Excel','XLSX']){
    for(const prohibition of ['cannot','must never','may not']){
     const pair=[actor+' can export Excel files.',other+' '+prohibition+' export '+ext+' files.']
     for(const clauses of [pair,[...pair].reverse()]){
      const s='📋 Build a dashboard. '+clauses.join(' ')
      const r=inspect(s)
      const conflict=actor===other&&['Excel','XLSX'].includes(ext)
      assert.equal(r.tasks.includes('Export'),!conflict,s)
      assert.equal(r.delivery.tests.filter(t=>t.id==='Export').length,conflict?0:2,s)
      assert.equal(r.facts.some(f=>f.id==='Export'&&f.conflict),conflict,s)
      verify(s,r);n++
     }
    }
   }
  }
 }
 assert.equal(n,384)
})
test('local pronoun references retain both the role and the negative clause',()=>{
 const s='Only managers can export reports. Interns can view reports but cannot export them.'
 const r=inspect(s)
 const intern=r.facts.find(f=>f.id==='Export'&&f.permission?.actor==='intern')
 assert.equal(intern.permission.mode,'deny')
 assert.equal(intern.permission.object,'report')
 assert.equal(intern.quote,'Interns can view reports but cannot export them')
 verify(s,r)
 assert.ok(!inspect('Can export them.').tasks.includes('Export'))
 assert.ok(!inspect('Managers can export them.').tasks.includes('Export'))
})
test('exclusive roles, broad groups, unsupported conditions and approvals stay unresolved',()=>{
 for(const s of [
  'Only managers can export CSV. Analysts can export CSV.',
  'Employees cannot export PDF files. Managers can export PDF files.',
  'Managers can export CSV if the owner agrees.',
  'Managers can only export reports.',
  'Managers can export reports only after finance approval.'
 ]){
  const r=inspect(s)
  assert.ok(!r.tasks.includes('Export'),s)
  assert.ok(!r.delivery.tests.some(t=>t.id==='Export'),s)
  assert.ok(!r.questions.some(q=>c.mode(r,q)==='permission'),s)
 }
})
test('strictly opposite rules allow a reversible choice with audit evidence',()=>{
 const s='Build a dashboard. Managers can export CSV. Managers cannot export CSV. Notifications depend on export.'
 const baseline=inspect(s)
 for(const action of ['Allow','Deny']){
  const r=inspect(s,[answer(baseline,'Export',action)])
  assert.equal(r.tasks.includes('Notifications'),action==='Allow')
  assert.equal(r.facts.filter(f=>f.kind==='Superseded').length,1)
  const rules=r.delivery.tests.filter(t=>t.id==='Export')
  assert.equal(rules.length,1)
  assert.ok(rules[0].text.includes('shall '+action.toLowerCase()))
  assert.ok(drafts.make(r)[1].includes('Superseded'))
  verify(s,r)
 }
 assert.deepEqual(inspect(s),baseline)
})
test('optional prerequisite never creates a checkbox in either clause order',()=>{
 for(const suffix of ['Export depends on login. Maybe add login.','Maybe add login. Export depends on login.']){
  const s='Build a dashboard. '+suffix,r=inspect(s)
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.equal(r.questions[0].id,'Login')
  assert.doesNotMatch(drafts.make(r)[2],/^\[ \].*(login|export)/im)
  const granted=inspect(s,[answer(r,'Login','Include')])
  assert.deepEqual(granted.delivery.stages,[['Dashboard','Login'],['Export']])
  assert.deepEqual(inspect(s,[answer(r,'Login','Defer')]).tasks,['Dashboard'])
 }
})
test('referenced prerequisites are distinguishable from work that must be built',()=>{
 const s='Build a dashboard. Notifications depend on export. Export depends on login.'
 const r=inspect(s)
 assert.deepEqual(r.tasks,['Dashboard'])
 assert.equal(r.questions[0].downstreamImpact,2)
 for(const action of ['Available','Include','Defer']){
  const after=inspect(s,[answer(r,'Prerequisite · Login',action)])
  assert.equal(after.tasks.includes('Login'),action==='Include')
  assert.equal(after.tasks.includes('Notifications'),action!=='Defer')
  if(action!=='Defer')assert.ok(after.tasks.indexOf('Export')<after.tasks.indexOf('Notifications'))
  verify(s,after)
 }
})
test('releasing one of two independent prerequisites leaves the other in force',()=>{
 const s='Add notifications. Notifications depend on login. Notifications depend on payments. Maybe add login. Maybe add payments.'
 const log=[answer(inspect(s),'Login','Include')]
 const partial=inspect(s,log)
 assert.ok(!partial.tasks.includes('Notifications'))
 log.push(answer(partial,'Payments','Include'))
 assert.ok(inspect(s,log).tasks.includes('Notifications'))
 assert.ok(!inspect(s,log,['Login']).tasks.includes('Notifications'))
})
test('acceptance is re-opened on material scope change while unrelated answers survive',()=>{
 const s='Build a dashboard. Maybe add chat.'
 const r=inspect(s),first=answer(r,'Acceptance','Confirm','Render the dashboard in two seconds')
 const deadline=answer(r,'Deadline','Confirm','12 March 2027')
 const log=[first,deadline,answer(r,'Chat','Include')],changed=inspect(s,log)
 assert.equal(changed.answers[0].inactive,true)
 assert.equal(changed.answers[1].inactive,false)
 assert.ok(changed.gaps.includes('Acceptance'))
 assert.match(drafts.make(changed)[1],/inactive after scope change/)
 assert.ok(!inspect(s,log.slice(0,2)).gaps.includes('Acceptance'))
})
test('a change preview retains unrelated work and distinguishes risks from explicit paths',()=>{
 const s='Build an e-commerce website with login, payments and order tracking. Notifications depend on login.'
 const r=inspect(s),prior=inspect(s,[answer(r,'Acceptance','Confirm','The shopper must sign in')])
 const frozen=JSON.stringify(prior)
 const preview=c.simulate(prior,'Remove login and allow guest checkout.')
 assert.deepEqual(preview.add,['Guest checkout'])
 assert.deepEqual(preview.remove,['Login'])
 assert.ok(preview.retained.includes('Payments'))
 assert.deepEqual(preview.affected.map(x=>x.path),[['Login','Notifications']])
 assert.ok(preview.questions.some(q=>q.includes('ownership')))
 assert.deepEqual(preview.recheck,['Acceptance'])
 assert.equal(preview.checks[0].id,'Guest checkout')
 assert.equal(JSON.stringify(prior),frozen)
 assert.throws(()=>c.simulate(prior,'Remove login if legal agrees.'))
 assert.throws(()=>c.simulate(prior,'Add login. Remove login.'))
 assert.throws(()=>c.simulate(prior,'Remove login. Add undefinedfeature.'))
})
test('changed permissions with the same state propagate to dependent features',()=>{
 const s='Managers can export CSV files. Notifications depend on export.'
 const t=s.replace('Managers','Analysts')
 const a=inspect(s),b=inspect(t)
 const delta=states.compareSnapshots(states.project(a,s),states.project(b,t),a,b)
 assert.equal(delta.revised[0].label,'Export')
 assert.equal(delta.affected[0].task,'Notifications')
})
test('guest verification stays critical until the client confirms a method',()=>{
 const s='Build a website with guest checkout and order tracking.'
 const initial=inspect(s)
 assert.equal(initial.questions[0].id,'Guest verification')
 const r=inspect(s,[answer(initial,'Guest verification','Confirm','Client will supply a verified order link')])
 assert.ok(!r.gaps.includes('Guest verification'))
 assert.ok(r.gaps.includes('Acceptance'))
})
