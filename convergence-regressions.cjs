'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const D=require('./dist/drafts.js')
test('convergence preserves adaptive metadata and adds exact conflict/readiness evidence to canonical workflow',()=>{
 const text='Build a five-page website. Launch on February 11, 2027. Launch requires approved photographs from Asha. Asha will deliver the approved photographs February 15, 2027.'
 const session=W.create(text),r=W.audit(session).report
 assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.evidence.some(e=>e.quote.includes('February 11'))&&i.evidence.some(e=>e.quote.includes('February 15'))))
 assert.ok(r.acceptanceReadiness.items.some(i=>i.status==='blocked'))
 assert.ok(Array.isArray(r.readiness),'legacy readiness rows remain compatible')
 assert.ok(r.questions.some(q=>q.w>=9&&Array.isArray(q.covers)&&Number.isFinite(q.priorityScore)))
 for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
 assert.match(D.make(r)[1],/blocking scope issues/i)
 assert.match(D.make(r)[1],/blocked deliverable checks/i)
})
test('unrecognized low-risk reply remains recorded but does not falsely settle the original question',()=>{
 let s=W.create('Build a website. Add a contact form.')
 const q=W.audit(s).report.questions.find(q=>q.id==='Content owner')
 assert(q)
 s=W.commit(s,W.preview(s,'Yes.',{questionId:q.id}))
 const r=W.audit(s).report
 assert.ok(r.questions.some(x=>x.id===q.id),'unrecognized answer cannot hide an unresolved topic')
 assert.ok(r.answers.some(a=>a.id===q.id&&!a.recognized)||r.staleAnswers.some(a=>a.id===q.id))
 assert.ok(r.gaps.includes(q.id))
})
test('main state-machine rejects altered preview payloads and repeat commit of the same preview',()=>{
 const s=W.create('Build a three-page website. No payments.')
 const p=W.preview(s,'Make it five pages.',{mode:'pages'})
 p.event.text='Add payments.'
 assert.throws(()=>W.commit(s,p),/invalid|altered|out of date/i)
 const clean=W.preview(s,'Make it five pages.',{mode:'pages'})
 const next=W.commit(s,clean)
 assert.match(D.make(W.audit(next).report)[2],/five pages/)
 assert.throws(()=>W.commit(s,clean),/invalid|out of date/i)
 assert.throws(()=>W.commit(next,clean),/out of date/i)
})
test('pre-convergence editable schema version 1 history replays without changes',()=>{
 const fixture=require('./qa/convergence-saved-v1.json')
 const restored=W.deserialize(JSON.stringify(fixture))
 assert.deepEqual(restored,fixture)
 const effective=W.audit(restored).report
 assert.match(D.make(effective)[2],/five pages/)
 assert.equal(restored.events.at(-1).status,'rejected')
 assert.equal(restored.events.at(-2).status,'undone')
})

for(const exclusive of [false,true])test('Hold and Resume preserve '+(exclusive?'exclusive':'positive')+' scoped export grant',()=>{
 const grant=(exclusive?'Only warehouse':'Warehouse')+' supervisors may export CSV'
 const source='Build a website. '+grant+'.'
 const W=require('./dist/workflow.js'),session=W.create(source)
 const original=W.audit(session).report
 const paused=W.audit(session,new Set(['Export'])).report
 assert.ok(original.tasks.includes('Export'))
 assert.equal(paused.tasks.includes('Export'),false)
 assert.ok(paused.tasks.includes('Website'))
 const fact=paused.facts.find(f=>f.id==='Export')
 assert.equal(fact.kind,'Unclear')
 assert.equal(fact.held,true)
 assert.equal(fact.permission.mode,exclusive?'only':'allow')
 assert.equal(fact.quote,grant)
 assert.equal(source.slice(fact.at,fact.at+fact.quote.length),grant)
 assert.ok(paused.choices.includes('Export'))
 assert.equal(paused.questions.filter(q=>q.id==='Export'&&q.reason==='You marked this item for confirmation.').length,1)
 const resumed=W.audit(session,new Set()).report
 assert.deepEqual(resumed,original)
})

const denseClauses=Array.from({length:80},(_,i)=>'Only regional warehouse '+String.fromCharCode(97+Math.floor(i/26))+String.fromCharCode(97+i%26)+' supervisors may export CSV.')
test('generated drafts enforce editable restore limit for dense scope rules',()=>{
 const source=denseClauses.join(' ')
 assert.ok(source.length<8000)
 assert.throws(()=>D.make(W.audit(W.create(source)).report),/too dense.*shorter/i)
})
test('over-limit proposed reply cannot create an accept-ready preview or mutate prior review',()=>{
 const source=denseClauses.slice(0,40).join(' '),reply=denseClauses.slice(40).join(' ')
 const session=W.create(source),before=JSON.stringify(session),drafts=D.make(W.audit(session).report)
 assert.ok(drafts.every(x=>x.length<=262144))
 assert.ok(reply.length<=3000)
 assert.throws(()=>W.preview(session,reply),/too dense.*shorter/i)
 assert.equal(JSON.stringify(session),before)
 assert.deepEqual(D.make(W.audit(session).report),drafts)
})
test('independent security density reproduction rejected while sparse policies remain editable',()=>{
 const words='warehouse,billing,service,clinical,finance,academic,regional,technical,design,marketing,support,legal,operations,logistics,hospital,school,retail,customer,account,software,information,audit,junior,senior,project,local'.split(',')
 const scenarios=Array.from({length:80},(_,i)=>'Only '+words[i%26]+' '+words[Math.floor(i/26)]+' supervisors may export CSV.')
 const makeRequest=count=>'Build a dashboard. '+scenarios.slice(0,count).join(' ')
 assert.ok(makeRequest(80).length<8000)
 assert.throws(()=>D.make(W.audit(W.create(makeRequest(80))).report),/too dense.*shorter/i)
 const sparse=D.make(W.audit(W.create(makeRequest(2))).report)
 assert.ok(sparse.every(text=>text.length<=D.MAX_DRAFT_LENGTH))
 assert.match(sparse[1],/Build|Create/)
})

test('legacy exported acceptance wording agrees with scoped readiness after accepted release revision',()=>{
 let s=W.create('Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.')
 s=W.commit(s,W.preview(s,'Make it five pages.',{mode:'pages'}))
 const clause=W.clauses(W.audit(s).eff).find(c=>c.quote==='Launch date must be January 4, 2027.')
 assert.ok(clause)
 s=W.commit(s,W.preview(s,'Launch date must be January 10, 2027. Each page must have a unique title.',{mode:'clause',clause}))
 const r=W.audit(s).report
 assert.equal(r.readiness.find(i=>i.id==='Launch').criteria.length,0)
 const website=r.readiness.find(i=>i.id==='Website').criteria
 assert.deepEqual(website.map(c=>c.quote),['Each page must have a unique title'])
 assert.equal(website[0].messageId,'reply-2')
 const rich=r.acceptanceReadiness.items.find(i=>i.id==='Website')
 assert.deepEqual(website,rich.criteria.map(c=>c.evidence))
 const brief=D.make(r)[1]
 assert.match(brief,/^- Launch \(on hold\):.*acceptance to confirm$/m)
 assert.match(brief,/^- Website \(in scope\):.*acceptance Each page must have a unique title \[reply-2:/m)
})
test('explicit Launch acceptance label maps only to Launch in both readiness views',()=>{
 const source='Build a website. Launch requires approved copy. Launch acceptance: returns HTTP 200.'
 const r=W.audit(W.create(source)).report
 assert.deepEqual(r.acceptanceReadiness.items.find(i=>i.id==='Launch').criteria.map(c=>c.quote),['Launch acceptance: returns HTTP 200'])
 assert.deepEqual(r.readiness.find(i=>i.id==='Launch').criteria,r.acceptanceReadiness.items.find(i=>i.id==='Launch').criteria.map(c=>c.evidence))
 assert.equal(r.readiness.find(i=>i.id==='Website').criteria.length,0)
 assert.equal(r.acceptanceReadiness.items.find(i=>i.id==='Website').criteria.length,0)
})
