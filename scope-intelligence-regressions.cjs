'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const baseline=require('./dist/review.js')
const api=fs.existsSync(require('node:path').join(__dirname,'dist/scope-intelligence.js'))?require('./dist/scope-intelligence.js'):{reconcile:(source,base)=>base}
const result=s=>api.reconcile(s,baseline(s))
const analysis=s=>result(s).scopeIntelligence||{issues:[],edges:[],scope:[],revisions:[],blockedTasks:[],blockers:[]}
const scope=(s,type)=>analysis(s).scope.filter(p=>p.type===type)
const issue=(s,kind)=>analysis(s).issues.find(p=>p.kind===kind)
const original='Build a three-page website. Launch on January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved copy January 8, 2027.'
test('explicit launch date before same-owner required approved copy is a blocked release',()=>{
 const a=analysis(original)
 assert.ok(a.blockedTasks.includes('Launch'))
 const i=a.issues.find(x=>x.kind==='schedule-conflict')
 assert.ok(i)
 assert.equal(i.evidence.length,3)
 assert.ok(a.edges.some(e=>e.task==='Launch'&&e.requires==='Approved content'))
 assert.ok(a.blockers.some(e=>e.tasks.includes('Launch')))
})
test('scope analysis has exact original UTF-16 source evidence',()=>{
 const s='🚀 Start. '+original
 const a=analysis(s)
 assert.ok(a.issues.length)
 for(const e of a.issues.flatMap(i=>i.evidence).concat(a.edges.flatMap(i=>i.evidence))) assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
})
test('later launch clears chronology conflict but does not imply approved copy arrived',()=>{
 const s=original.replace('January 4, 2027','January 10, 2027')
 const a=analysis(s)
 assert.equal(a.issues.some(i=>i.kind==='schedule-conflict'),false)
 assert.ok(a.issues.some(i=>i.kind==='approval-pending'))
 assert.ok(a.blockedTasks.includes('Launch'))
})
test('same calendar day requires timing clarification, not claimed date conflict',()=>{
 const s=original.replace('January 4, 2027','January 8, 2027')
 assert.equal(issue(s,'schedule-conflict'),undefined)
 assert.ok(issue(s,'approval-pending'))
})
test('ambiguous or missing year does not create schedule certainty',()=>{
 const s=original.replaceAll(', 2027','')
 assert.equal(issue(s,'schedule-conflict'),undefined)
 assert.ok(issue(s,'schedule-uncertain'))
})
test('invalid calendar date is not compared',()=>{
 const s=original.replace('January 4, 2027','February 30, 2027')
 assert.equal(issue(s,'schedule-conflict'),undefined)
 assert.ok(issue(s,'schedule-uncertain'))
})
test('unrelated content owner does not satisfy stated prerequisite',()=>{
 const s=original.replace('Priya will deliver approved copy','Anita will deliver approved copy')
 assert.equal(issue(s,'schedule-conflict'),undefined)
 assert.ok(issue(s,'schedule-uncertain'))
})
test('dates without explicit dependency do not manufacture dependency',()=>{
 const s='Build a website. Launch on January 4, 2027. Priya will deliver approved copy January 8, 2027.'
 const a=analysis(s)
 assert.equal(a.issues.some(i=>i.kind==='schedule-conflict'),false)
 assert.equal(a.edges.length,0)
})
test('refund-exclusive actor and second allow require clarification not role hierarchy assumption',()=>{
 const s='Only finance managers may approve refunds. Support agents may approve refunds.'
 const i=issue(s,'permission-overlap')
 assert.ok(i)
 assert.equal(i.evidence.length,2)
 assert.equal(scope(s,'permission').length,2)
 assert.ok(result(s).questions.some(q=>q.id.startsWith('Scope · ')))
})
test('explicit separate nonexclusive refund grants are not a contradiction',()=>{
 const s='Finance managers may approve refunds. Support agents may approve refunds.'
 assert.equal(scope(s,'permission').length,2)
 assert.equal(issue(s,'permission-overlap'),undefined)
})
test('same actor explicit allow versus denial blocks permission',()=>{
 const s='Support agents may approve refunds. Support agents must not approve refunds.'
 assert.ok(issue(s,'permission-conflict'))
})
test('different actor explicit allow versus deny preserves disjoint clauses',()=>{
 const s='Finance managers may approve refunds. Support agents must not approve refunds.'
 assert.equal(scope(s,'permission').length,2)
 assert.equal(issue(s,'permission-conflict'),undefined)
})
test('card numbers ban and transaction history requirement are scoped independently',()=>{
 const s='Take online payments. Do not store card numbers. Store transaction history.'
 const x=result(s)
 assert.equal(scope(s,'storage').length,2)
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.field==='card numbers'&&f.kind==='Excluded'))
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.field==='transaction history'&&f.kind==='Required'))
 assert.equal(x.facts.some(f=>f.id==='Store'&&f.conflict),false)
 assert.equal(x.questions.some(q=>q.id==='Store'),false)
 assert.equal(x.tasks.includes('Store'),false)
})
test('same storage object allow/deny surfaces conflict not silent policy selection',()=>{
 const s='Do not store card numbers. Store card numbers.'
 assert.ok(issue(s,'storage-conflict'))
})
test('actor-specific appointment cancellation rules do not conflict',()=>{
 const s='Build a booking app. Users may cancel until 24 hours before the appointment. Staff may cancel at any time.'
 const policies=scope(s,'cancellation')
 assert.equal(policies.length,2)
 assert.ok(policies.some(p=>p.actor==='user'&&p.hoursBefore===24))
 assert.ok(policies.some(p=>p.actor==='staff'&&p.policy==='any-time'))
 assert.equal(issue(s,'cancellation-conflict'),undefined)
})
test('same actor incompatible cancellation rules require decision',()=>{
 const s='Build a booking app. Users may cancel until 24 hours before the appointment. Users may cancel at any time.'
 assert.ok(issue(s,'cancellation-conflict'))
})
test('explicit revision is a proposal; original page count retained until review',()=>{
 const s='Build 5 pages. Actually change the scope to 3 pages. Deliver by January 20, 2027.'
 const a=analysis(s)
 assert.equal(a.revisions.length,1)
 assert.equal(a.revisions[0].from,5)
 assert.equal(a.revisions[0].to,3)
 assert.equal(a.revisions[0].status,'proposed')
 const x=result(s)
 assert.ok(x.facts.some(f=>f.id==='Pages'&&f.kind==='Constraint'&&f.quote==='5 pages'))
 assert.ok(x.facts.some(f=>f.id==='Pages'&&f.kind==='Unclear'&&f.quote==='3 pages'))
})
test('two bare incompatible page counts remain baseline conflict, not inferred revision',()=>{
 const s='Build 5 pages. Build 3 pages.'
 assert.equal(analysis(s).revisions.length,0)
 assert.ok(result(s).facts.some(f=>f.id==='Pages'&&f.conflict))
})
test('reconciliation does not mutate frozen baseline object',()=>{
 const s=original, b=baseline(s), before=JSON.stringify(b)
 api.reconcile(s,b)
 assert.equal(JSON.stringify(b),before)
})
test('unrelated baseline review unchanged apart from appended scope result',()=>{
 const s='Build a website with a contact form and a blog. Use WordPress.'
 const b=baseline(s), x=result(s)
 const {scopeIntelligence,...rest}=x
 assert.deepEqual(rest,b)
})
test('unrecognized actor policies do not invent parsed grants',()=>{
 const s='Maybe finance managers may approve refunds. Support agents may approve refunds depending on policy.'
 assert.equal(scope(s,'permission').length,0)
})
test('bounded input rejects source exceeding existing limit',()=>{
 assert.throws(()=>api.reconcile('x'.repeat(8001),{facts:[]}),/8000|8,000/)
})
test('explicit simple dependency syntax propagates exclusion through two tasks',()=>{
 const s='Build a dashboard. Add CSV export. Add notifications. Export requires login. Notifications require export. No login.'
 const a=analysis(s)
 assert.ok(a.edges.some(e=>e.task==='Export'&&e.requires==='Login'))
 assert.ok(a.edges.some(e=>e.task==='Notifications'&&e.requires==='Export'))
 assert.ok(a.blockedTasks.includes('Export'))
 assert.ok(a.blockedTasks.includes('Notifications'))
 assert.ok(a.issues.some(i=>i.kind==='blocked-prerequisite'&&i.tasks.includes('Notifications')))
})
test('explicit pending approval on export keeps it out of ready tasks',()=>{
 const s='Build a website. Add login only after security approval. Add CSV export pending finance approval.'
 const a=analysis(s)
 assert.ok(a.blockedTasks.includes('Login'))
 assert.ok(a.blockedTasks.includes('Export'))
 assert.ok(a.issues.some(i=>i.kind==='approval-pending'&&i.tasks.includes('Export')))
 assert.equal(result(s).tasks.includes('Export'),false)
})
test('scoped retention lower-bound versus delete-after conflict asks decision',()=>{
 const s='Build a member portal. Do not retain payment card numbers. Retain personal account data for 90 days. Delete personal data after 30 days.'
 assert.ok(issue(s,'retention-conflict'))
 assert.ok(scope(s,'storage').some(p=>p.object==='card numbers'&&p.mode==='deny'))
})
test('same data retention/deletion dates compatible and unrelated data dates independent',()=>{
 const s='Retain personal account data for 30 days. Delete personal data after 30 days. Retain transaction history for 90 days.'
 assert.equal(issue(s,'retention-conflict'),undefined)
})
test('explicit circular task dependencies do not hang and block execution',()=>{
 const s='Build a dashboard. Add CSV export. Add notifications. Export requires notifications. Notifications require export.'
 const a=analysis(s)
 assert.ok(a.blockedTasks.includes('Export'))
 assert.ok(a.blockedTasks.includes('Notifications'))
 assert.ok(a.issues.some(i=>i.kind==='dependency-cycle'))
})
test('new transitive impact paths carry exact evidence for each edge',()=>{
 const s='Build a dashboard. Add CSV export. Add notifications. Export requires login. Notifications require export. No login.'
 const x=result(s)
 const impact=x.graph.impact.find(i=>i.prerequisite==='Login').affected.find(a=>a.task==='Notifications')
 assert.deepEqual(impact.path,['Login','Export','Notifications'])
 assert.equal(impact.evidence.length,2)
 for(const e of impact.evidence)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 assert.ok(x.inference.some(i=>i.task==='Notifications'&&i.path.join('|')==='Notifications|Export|Login'))
})
test('semantic graph classification edges reflect reconciled facts and current indexes',()=>{
 const s='Take online payments. Do not store card numbers. Store transaction history.'
 const x=result(s)
 assert.ok(x.semanticGraph.edges.some(e=>e.relation==='classifies'&&e.quote==='Store transaction history'&&e.status==='Required'))
 const nodes=new Map(x.semanticGraph.nodes.map(n=>[n.id,n]))
 for(const e of x.semanticGraph.edges.filter(e=>e.relation==='classifies')){
   const f=x.facts[Number(nodes.get(e.from).label)]
   assert.ok(f)
   assert.equal(f.quote,e.quote)
   assert.equal(f.at,e.at)
   assert.equal(f.kind,e.status)
 }
})
test('scope refinement does not promote user-held storage clause',()=>{
 const s='Take online payments. Store transaction history.'
 const b=baseline(s,new Set(['Store']))
 assert.ok(b.facts.some(f=>f.held))
 const x=api.reconcile(s,b)
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.held&&f.kind==='Unclear'))
 assert.equal(x.tasks.includes('Data storage'),false)
})

test('dependency-only mention does not add confirmed standalone work',()=>{
 const s='Build a dashboard. Export requires login.'
 const x=result(s)
 assert.ok(x.scopeIntelligence.edges.some(e=>e.task==='Export'&&e.requires==='Login'))
 assert.equal(x.tasks.includes('Export'),false)
 assert.equal(x.tasks.includes('Login'),false)
 assert.ok(x.scopeIntelligence.issues.some(i=>i.kind==='dependency-scope-unconfirmed'))
})
test('explicit login exclusion stays excluded when only mentioned as export prerequisite',()=>{
 const s='Build a dashboard. Add CSV export. Add notifications. Export requires login. Notifications require export. No login.'
 const x=result(s)
 assert.ok(x.facts.some(f=>f.id==='Login'&&f.kind==='Excluded'&&f.quote==='No login'))
 assert.equal(x.facts.some(f=>f.id==='Login'&&f.kind==='Required'),false)
})
test('accepted move-date wording and present-tense assigned delivery are understood, duplicate same-date copies not conflict',()=>{
 const s='Build a website. Launch requires approved page copy from Priya. Priya will deliver approved copy January 8, 2027. Change to five pages, and move launch to January 10, 2027. Priya still supplies approved copy January 8, 2027.'
 const a=analysis(s)
 assert.equal(a.issues.some(i=>i.kind==='schedule-uncertain'),false)
 assert.equal(a.issues.some(i=>i.kind==='schedule-conflict'),false)
 assert.ok(a.issues.some(i=>i.kind==='approval-pending'))
})
test('two distinct delivery dates are unresolved rather than silently using last',()=>{
 const s=original+' Priya still supplies approved copy January 3, 2027.'
 assert.ok(issue(s,'schedule-uncertain'))
 assert.equal(issue(s,'schedule-conflict'),undefined)
})

test('repeated explicit role clauses do not create quadratic duplicate issues',()=>{
 const s=('Only finance managers may approve refunds. Support agents may approve refunds. ').repeat(80)
 const a=analysis(s)
 assert.equal(a.limited,false)
 assert.equal(a.issues.filter(i=>i.kind==='permission-overlap').length,1)
 assert.equal(a.scope.filter(p=>p.type==='permission').length,2)
 assert.ok(a.questions.length<=2)
})
test('semantically duplicate storage spellings are refined independently without duplicate scope rules',()=>{
 const s='Take online payments. Do not store card numbers. Never store card numbers. Keep transaction history. Store transaction history.'
 const x=result(s)
 assert.equal(scope(s,'storage').length,2)
 assert.equal(x.facts.some(f=>f.id==='Store'&&f.conflict),false)
})

