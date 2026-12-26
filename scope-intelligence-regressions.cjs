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
 // Main's scoped quantity parser retains the complete original clause, not just the numeric token.
 assert.ok(x.facts.some(f=>f.id==='Pages'&&f.kind==='Constraint'&&f.quote==='Build 5 pages'&&f.quantity?.value===5&&s.slice(f.at,f.at+f.quote.length)===f.quote))
 assert.ok(x.facts.some(f=>f.id==='Pages'&&f.kind==='Unclear'&&f.quote==='Actually change the scope to 3 pages'&&f.quantity?.value===3&&s.slice(f.at,f.at+f.quote.length)===f.quote))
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

test('approved photographs scheduled after release are the exact asset prerequisite',()=>{
 const s='Build a website. Launch on January 4, 2027. Launch requires approved photographs from Priya. Priya will deliver approved photographs January 8, 2027.'
 const a=analysis(s),i=issue(s,'schedule-conflict')
 assert.ok(i)
 assert.ok(a.edges.some(e=>e.requires==='Approved photographs'))
 assert.equal(i.evidence.length,3)
})
test('approved product photo alias does not conflate unrelated logo delivery',()=>{
 const s='Build a website. Go-live is 2027-01-04. Go-live requires approved product photos from Anita. Anita will send approved product photographs on 2027-01-08. Anita will supply approved logos on 2027-01-01.'
 const i=issue(s,'schedule-conflict')
 assert.ok(i)
 assert.ok(i.evidence.some(e=>e.quote.includes('product photographs')))
 assert.equal(i.evidence.some(e=>e.quote.includes('logos')),false)
})
test('a passive dated approved asset arrival links only when no owner was specified',()=>{
 const s='Launch on January 4, 2027. Launch requires approved images. Approved images will arrive January 8, 2027.'
 assert.ok(issue(s,'schedule-conflict'))
 const mismatched=s.replace('requires approved images','requires approved images from Anita')
 assert.equal(issue(mismatched,'schedule-conflict'),undefined)
 assert.ok(issue(mismatched,'schedule-uncertain'))
})
test('correction marker proposes page count instead of replacing it silently',()=>{
 const s='Build a six-page website. Correction: reduce the scope to four pages.'
 const a=analysis(s)
 assert.ok(a.revisions.some(r=>r.from===6&&r.to===4&&r.status==='proposed'))
 assert.ok(result(s).facts.some(f=>f.id==='Pages'&&f.kind==='Constraint'&&f.quote==='Build a six-page website'&&f.quantity?.value===6&&s.slice(f.at,f.at+f.quote.length)===f.quote))
 assert.ok(result(s).facts.some(f=>f.id==='Pages'&&f.kind==='Unclear'&&f.quote==='Correction: reduce the scope to four pages'&&f.quantity?.value===4&&s.slice(f.at,f.at+f.quote.length)===f.quote))
})
test('explicit revision after website with page count is a proposal',()=>{
 const s='Build a website with eight pages. Revision: change the page count to five pages.'
 assert.ok(analysis(s).revisions.some(r=>r.from===8&&r.to===5))
})
test('new role noun phrases are compared only for the explicit export format',()=>{
 const s='Only warehouse supervisors may export CSV. Contractors may export CSV.'
 const i=issue(s,'permission-overlap')
 assert.ok(i)
 assert.ok(i.tasks.includes('Export'))
 assert.ok(scope(s,'permission').some(p=>p.actor==='warehouse supervisor'&&p.object==='csv'))
 assert.equal(result(s).tasks.includes('Export'),false)
})
test('different export formats do not create a role membership conflict',()=>{
 const s='Only regional auditors may export PDF. External contractors may export CSV.'
 assert.equal(issue(s,'permission-overlap'),undefined)
 assert.equal(scope(s,'permission').length,2)
})
test('same qualified export role explicit allow and deny is unresolved',()=>{
 const s='Warehouse supervisors may export CSV. Warehouse supervisors must not export CSV.'
 assert.ok(issue(s,'permission-conflict'))
 assert.equal(result(s).tasks.includes('Export'),false)
})
test('CVV prohibition and transaction identifiers retention are distinct scoped data types',()=>{
 const s='Take online payments. Do not store card CVVs. Retain transaction IDs.'
 const x=result(s)
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.kind==='Excluded'&&f.field==='card security codes'))
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.kind==='Required'&&f.field==='transaction identifiers'))
 assert.equal(x.facts.some(f=>f.id==='Store'),false)
 assert.equal(issue(s,'storage-conflict'),undefined)
})
test('card verification code synonyms conflict on same object while card numbers remain distinct',()=>{
 const s='Do not store card CVV. Save card security codes. Store card numbers.'
 assert.ok(issue(s,'storage-conflict'))
 const x=result(s)
 assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.field==='card numbers'&&f.kind==='Required'))
})
test('customer cancellation window and venue-staff prohibition preserve separate booking feature',()=>{
 const s='Build a booking app. Customers may cancel bookings until the start time. Venue staff must not cancel customer bookings.'
 const x=result(s)
 assert.ok(x.tasks.includes('Booking'))
 assert.ok(scope(s,'cancellation').some(p=>p.actor==='customer'&&p.policy==='until-start'))
 assert.ok(scope(s,'cancellation').some(p=>p.actor==='venue staff'&&p.policy==='deny'))
 assert.equal(issue(s,'cancellation-conflict'),undefined)
 assert.equal(x.questions.some(q=>q.id==='Booking'),false)
})
test('same actor cancellation grant and denial is unresolved, independent booking remains requested',()=>{
 const s='Create a reservation system. Members may cancel reservations until the start time. Members may not cancel reservations.'
 assert.ok(issue(s,'cancellation-conflict'))
 assert.ok(result(s).tasks.includes('Booking'))
})
test('actual global booking exclusion is not erased by scoped cancellation parsing',()=>{
 const s='Build a booking app. Do not build the booking feature. Customers may cancel bookings until the start time.'
 assert.equal(result(s).tasks.includes('Booking'),false)
})
test('overall budget ceiling contradicts exact price in the same currency',()=>{
 const s='Build an app. Budget exactly ₹40,000. Overall budget must not exceed ₹35,000.'
 const x=result(s)
 assert.ok(issue(s,'budget-conflict'))
 assert.equal(x.facts.filter(f=>f.id==='Budget'&&f.conflict).length,2)
})
test('project budget minimum and maximum with overlapping interval not conflict',()=>{
 const s='Project budget at least INR 25,000. Overall budget must not exceed ₹35,000.'
 assert.equal(issue(s,'budget-conflict'),undefined)
 assert.equal(result(s).facts.filter(f=>f.id==='Budget'&&f.kind==='Constraint').length,2)
})
test('different currencies remain unconverted; ask clarification on total budget',()=>{
 const s='Overall budget exactly USD 800. Project budget must not exceed INR 70,000.'
 assert.equal(issue(s,'budget-conflict'),undefined)
 assert.ok(issue(s,'budget-currency-uncertain'))
})

test('explicit inventory tracking prerequisite on conflicted barcode scanning blocks only dependent work',()=>{
 const s='Build a logistics dashboard. Add barcode scanning. Add inventory tracking. Inventory tracking requires barcode scanning. Never scan barcodes.'
 const x=result(s);assert.ok(x.graph.edges.some(e=>e.task==='Inventory tracking'&&e.requires==='Barcode scanning'));assert.equal(x.tasks.includes('Inventory tracking'),false);assert.ok(x.tasks.includes('Dashboard'))
})
test('different explicit dependency verbs form one cycle',()=>{
 const s='Build a dashboard. Add login. Add search. Add filters. Login depends on search. Search requires filters. Filters require login.'
 const x=result(s);assert.ok(['Login','Search','Filters'].every(t=>x.graph.cycleNodes.includes(t)&&!x.tasks.includes(t)));assert.ok(x.tasks.includes('Dashboard'));assert.ok(issue(s,'dependency-cycle'))
})
test('new alias dependency propagates mixed baseline edge conflict transitively',()=>{
 const s='Add inventory tracking. Add barcode scanning. Add CSV export. Inventory tracking requires scan barcodes. Export depends on inventory tracking. Never scan barcodes.'
 const x=result(s);assert.equal(x.tasks.includes('Inventory tracking'),false);assert.equal(x.tasks.includes('Export'),false);assert.ok(x.graph.impact.some(i=>i.prerequisite==='Barcode scanning'&&i.affected.some(a=>a.task==='Export')))
})
test('alias co-occurrence alone does not infer dependency',()=>{
 const s='Build a dashboard with inventory tracking and barcode scanning.'
 assert.equal(analysis(s).edges.length,0)
})
test('explicit clinical permission role overlap requires review',()=>{
 const s='Only ward physicians may view patient records. Clinic receptionists may view patient records.'
 assert.ok(issue(s,'permission-overlap'));assert.ok(scope(s,'permission').some(p=>p.actor==='ward physician'&&p.action==='read'))
})
test('distinct clinical resource access is not mistaken for same object conflict',()=>{
 const s='Only ward physicians may view patient records. Clinic receptionists may view appointment details.'
 assert.equal(issue(s,'permission-overlap'),undefined);assert.equal(scope(s,'permission').length,2)
})
test('persist card security code prohibition and retain order identifiers remain separate',()=>{
 const s='Build an online shop. Never persist card security codes. Retain order identifiers.'
 const x=result(s);assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.field==='card security codes'&&f.kind==='Excluded'));assert.ok(x.facts.some(f=>f.id==='Data storage'&&f.field==='order identifiers'&&f.kind==='Required'));assert.equal(issue(s,'storage-conflict'),undefined)
})
test('correction can attach to explicit standalone requested page count',()=>{
 const s='Build a website. We need six pages. Correction: reduce the scope to four pages.'
 assert.ok(analysis(s).revisions.some(r=>r.from===6&&r.to===4))
})
test('deictic replacement must have an adjacent explicit page-count anchor',()=>{
 const s='Build a website. Four pages. Update: replace that with six pages.'
 assert.ok(analysis(s).revisions.some(r=>r.from===4&&r.to===6));assert.equal(analysis('Build a website. Four pages. Add payments. Update: replace that with six pages.').revisions.length,0)
})
test('several conflicting original page counts are not implicitly superseded',()=>{
 const s='Build a website. Four pages. Five pages. Update: replace that with six pages.'
 assert.equal(analysis(s).revisions.length,0)
})

