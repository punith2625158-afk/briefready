const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow')
const D=require('./dist/drafts')
const review=input=>W.audit(W.create(input)).report
const has=(r,id,kind)=>r.facts.some(f=>f.id===id&&f.kind===kind)
const issue=(r,kind)=>r.scopeIntelligence.issues.find(i=>i.kind===kind)

for(const [first,second] of [
  ['Only managers can export reports','Everyone can export reports'],
  ['All users may export CSV','Only admins can export CSV'],
  ['Managers can export reports','Managers cannot export reports'],
  ['Guests cannot export reports','Everyone may export reports']
])test('Resolve export audience before committing work — '+first+' / '+second,()=>{
  const r=review('Build a dashboard. '+first+'. '+second+'.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.kind.startsWith('permission-')))
  assert.doesNotMatch(D.make(r)[2],/^\[ \].*export/im)
  for(const q of [first,second])assert.ok(r.facts.some(f=>f.kind==='Unclear'&&f.quote===q))
})
test('Keep report export restrictions and separate unrelated formats',()=>{
  const r=review('Only managers can export reports. Guests can export PDF.')
  assert.deepEqual(r.tasks,['Export'])
  assert.match(D.make(r)[2],/^\[ \].*Only managers can export reports.*Guests can export PDF/im)
  assert.ok(has(review('Managers cannot export reports.'),'Export','Constraint'))
})
test('Questions about export access are never grants',()=>{
  for(const q of ['Only managers can export reports?', 'Everyone can export CSV?', 'Guests can export PDF?']){
    const r=review(q)
    assert.ok(!r.tasks.includes('Export'))
    assert.ok(!has(r,'Export','Required'))
  }
})

test('Shared exclusions reach both the facts and exported checklist',()=>{
  const r=review('Build a website. Login and payments are not required.')
  for(const id of ['Login','Payments'])assert.ok(has(r,id,'Excluded'))
  assert.deepEqual(r.tasks,['Website'])
  assert.doesNotMatch(D.make(r)[2],/^\[ \].*(login|payments)/im)
})
test('Parallel negative inherits a stated requirement predicate only',()=>{
  const r=review('Login is required but payments are not.')
  assert.ok(has(r,'Payments','Excluded'))
  assert.deepEqual(r.tasks,['Login'])
})
for(const [input,id] of [['No blog, add search.','Search'],['No blog needed, just a contact form.','Contact form']]){
  test('Independent instructions preserve source offsets — '+input,()=>{
    const r=review(input)
    assert.ok(has(r,'Blog','Excluded'))
    assert.deepEqual(r.tasks,[id])
    for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
  })
}
test('Saving, restoring and undoing a client correction preserves exclusions',()=>{
  const s=W.create('No blog, add search.')
  const p=W.preview(s,'No blog, add login.',{mode:'clause',clause:W.clauses(W.effective(s))[0]})
  const restored=W.deserialize(W.serialize(W.commit(s,p,true)))
  assert.deepEqual(W.audit(restored).report.tasks,['Login'])
  assert.deepEqual(W.audit(W.undo(restored)).report.tasks,['Search'])
})
// Synthetic examples from Defect Hunter execution 12. Expectations reviewed separately.
test('Past sign-off is evidence, and a pending production gate blocks launch only',()=>{
  const input='The product manager signed off on the new Search feature and Login workflow yesterday. Final deployment to production remains blocked until the security officer signs the compliance audit checklist.'
  const r=review(input+' Build a dashboard.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.ok(has(r,'Approval','Constraint'))
  assert.ok(!r.questions.some(q=>q.id==='Access'))
  assert.deepEqual([...r.scopeIntelligence.blockedTasks],['Launch'])
  assert.match(issue(r,'release-signature').question,/security officer/)
  assert.ok(review(input+' Add search.').tasks.includes('Search'))
})
test('Quality expectations never create a second application',()=>{
  const r=review('Revamp the user Password reset flow to be fast and user-friendly. The system must feel snappy on mobile devices and provide clear feedback when validation fails.')
  assert.deepEqual(r.tasks,['Password reset'])
  assert.ok(has(r,'Quality','Unclear'))
})
test('Raw event retention needs a privacy decision without asserting impossibility',()=>{
  const r=review('Ensure absolute user anonymity and zero persistent tracking, while storing complete raw user clickstream logs for thirty days for internal debugging.')
  assert.equal(issue(r,'tracking-retention').severity,'review')
  assert.ok(!issue(review('Ensure anonymity. Store aggregated totals.'),'tracking-retention'))
})
test('An outage threshold is distinct from a delivery deadline',()=>{
  const r=review('Integrate real-time support Chat across the website and mobile app. If the third-party provider experiences an outage exceeding two hours, fallback to an asynchronous email ticketing flow instead of dropping the user message.')
  assert.ok(issue(r,'outage-fallback'))
  assert.ok(!has(r,'Timing','Unclear'))
})
test('Sign-off conditions leave the gated feature out of unconditional work',()=>{
  const r=review('Build a website. Add chat provided that the security lead gives formal sign-off.')
  assert.deepEqual(r.tasks,['Website'])
  assert.ok(issue(r,'conditional-signoff'))
  assert.deepEqual(review('Build a website. Add chat.').tasks,['Website','Chat'])
})
test('Pilot and launch capacity differ without creating an extra app',()=>{
  const r=review('We need our custom Dashboard built to handle 500 concurrent users during the initial pilot phase next month. However, the system architecture must guarantee support for up to 5000 concurrent users from day one of the public launch.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.ok(has(r,'Capacity','Constraint'))
  assert.ok(!r.scopeIntelligence.issues.some(i=>i.blocking))
})
test('Conditional exclusions and questions remain open for review',()=>{
  for(const suffix of [' unless approved.','?']){
    const r=review('Login and payments are not required'+suffix)
    for(const id of ['Login','Payments'])assert.ok(has(r,id,'Unclear'))
  }
})

// Defect Hunter 13 supplies inputs only. Assertions describe reviewed behavior.
test('Telemetry storage and an external stream require a transfer decision',()=>{
  const input='The Website platform must store all user telemetry and personal analytics locally on European servers to comply with regional mandates. Simultaneously, another requirement specifies streaming all raw client telemetry logs directly to an external third-party US analytics vendor in real-time.'
  const r=review(input)
  assert.deepEqual(r.tasks,['Website'])
  const transfer=issue(r,'telemetry-transfer')
  assert.equal(transfer.severity,'review')
  assert.equal(transfer.evidence.length,2)
  for(const e of transfer.evidence)assert.equal(input.slice(e.at,e.at+e.quote.length),e.quote)
  assert.ok(!issue(review(input.split('.')[0]+'. Do not stream raw telemetry to a US vendor.'),'telemetry-transfer'))
})
test('Production sign-off blocks launch without inventing a design task',()=>{
  const r=review('Build a dashboard. The main Dashboard project requires sign-off from the Security Director before production deployment. The Project Manager clarifies that this review is a release prerequisite and gate, not an added engineering deliverable or design change.')
  assert.deepEqual(r.tasks,['Dashboard'])
  assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
  assert.match(issue(r,'release-signoff').question,/Security Director/)
})
test('Plural pipeline work survives a separate migration exclusion',()=>{
  const r=review('We need a modern reporting dashboard and automated daily data pipelines for business intelligence. Legacy database migration is explicitly out of scope for this SOW, as historical records will be archived manually by the internal IT team.')
  assert.ok(r.tasks.includes('Data pipeline'))
  assert.ok(has(r,'Data migration','Excluded'))
})
test('Message speed is quality, not a project due date',()=>{
  const r=review('The new Chat feature must deliver messages quickly and maintain a high standard of user satisfaction. While performance is important, no numeric latency thresholds or specific usability survey metrics have been defined by the product owner.')
  assert.ok(has(r,'Quality','Unclear'))
  assert.ok(!has(r,'Timing','Unclear'))
})
test('Separate mandatory and optional features preserve their own status',()=>{
  const r=review('Login is optional, payments are required.')
  assert.deepEqual(r.tasks,['Payments'])
  assert.ok(has(r,'Login','Unclear'))
})
test('Withdrawn permission pauses only the named work and survives restoration',()=>{
  const s=W.create('Add search and login. The client approved search yesterday. The client withdrew approval for search today.')
  const r=W.audit(W.deserialize(W.serialize(s))).report
  assert.deepEqual(r.tasks,['Login'])
  assert.equal(issue(r,'approval-withdrawn').evidence.length,2)
  assert.doesNotMatch(D.make(r)[2],/^\[ \].*search/im)
  assert.ok(!issue(review('Add search. Has the client withdrawn approval for search?'),'approval-withdrawn'))
})
test('A replacement decision clears a withdrawn approval and undo reinstates it',()=>{
  const s=W.create('Add search. The client revoked approval for search.')
  const p=W.preview(s,'The client has approved search.',{mode:'clause',clause:W.clauses(W.effective(s))[1]})
  const now=W.commit(s,p,true)
  assert.deepEqual(W.audit(now).report.tasks,['Search'])
  assert.ok(issue(W.audit(W.undo(now)).report,'approval-withdrawn'))
})
for(const [max,min,conflict] of [['under 1 second','at least 1200 ms',true],['under 0.5 s','at least 500 milliseconds',true],['at most 0.5 s','at least 500 ms',false],['under 1 second','over 999 ms',false]]){
  test('Response bounds '+max+' and '+min,()=>{
    const r=review('Build a dashboard. Dashboard response time must be '+max+'. Dashboard response time must be '+min+'.')
    assert.equal(!!issue(r,'metric-bounds-conflict'),conflict)
  })
}
test('An unnamed response target is not assigned to unrelated named services',()=>{
  const r=review('Response time must be under 1 second. Response time must be at least 1200 ms.')
  assert.ok(issue(r,'metric-bounds-conflict'))
  assert.ok(!issue(review('API response time must be under 1 second. App response time must be at least 1200 ms.'),'metric-bounds-conflict'))
})
test('Persistent user identifiers trigger a tracking review across sentences',()=>{
  const input='Do not track users across sessions. Retain raw clickstream logs with persistent user IDs for 30 days.'
  assert.equal(issue(review(input),'tracking-retention').evidence.length,2)
  assert.ok(!issue(review(input.replace('with persistent user IDs','without user IDs')),'tracking-retention'))
})
test('Checkout retains the bank-transfer-only market exception',()=>{
  const r=review('The client requests a fully functioning e-commerce store with integrated checkout. The functional overview notes that credit card processing is required for all regions, except that the Latin American market will launch initially with offline bank transfers only.')
  assert.ok(r.tasks.includes('Payments'))
  assert.match(issue(r,'regional-payment-exception').detail,/Latin American/)
})
test('Rollout support above an always-on ceiling requires a capacity decision',()=>{
  const input='We are building a new Customer Portal application. The system must support up to 5,000 active users simultaneously during the initial rollout. However, a later section of the specification states that peak capacity must not exceed 1,000 concurrent users at any given time.'
  const r=review(input)
  assert.equal(issue(r,'rollout-capacity').evidence.length,2)
  assert.ok(!issue(review(input.replace('5,000','1,000')),'rollout-capacity'))
  assert.ok(!issue(review(input.replace('at any given time','during the pilot')),'rollout-capacity'))
})
test('API response limits are distinct from app work',()=>{
  const r=review('The API response time must be below 0.5 seconds. The API response time must be at least 500 milliseconds.')
  assert.ok(issue(r,'metric-bounds-conflict'))
  assert.deepEqual(r.tasks,[])
})
test('A previous client decision cannot commission a new search feature',()=>{
  const note='The client approved search yesterday.'
  assert.deepEqual(review(note).tasks,[])
  assert.deepEqual(review(note+' Add search.').tasks,['Search'])
})

// Synthetic run 14 and independently specified boundary controls.
const [capacity14,chat14,gate14,privacy14,migration14]=[
  "We need the new App to support exactly 10,000 active users concurrently at launch. However, our infrastructure budget and hardware limits strictly cap peak capacity at 2,500 simultaneous users.",
  "The Website must feature real-time Chat for all standard visitors. Yet, if the user is classified as an enterprise tier account, Chat must be completely disabled and replaced by a static support email form.",
  "The Dashboard build has received formal sign-off from the VP of Product. Nevertheless, the Head of Security demands an independent penetration test before deployment can proceed.",
  "Our analytics pipeline must track every keystroke and local file path to optimize the Login flow. We do not store any personally identifiable information on our servers.",
  "The project includes a comprehensive Store and secure Payments module. Database migration from the legacy mainframe is explicitly out of scope for this initial phase."
]
const [reuse14,expiry14,equal14,width14]=[
  "Build password reset. Each reset link must stop working after one use. The same reset link must work twice.",
  "Build password reset. Reset links must expire after 15 minutes. Each reset link must remain valid for at least 1 hour.",
  "Build password reset. Reset links must expire after 60 minutes. Each reset link must remain valid for at least 1 hour.",
  "Build a website. Every button must be at least 24 CSS pixels wide. Every button must be exactly 20 CSS pixels wide."
]
test('A source and a phase qualifier cannot turn an exclusion into billable work',()=>{
  for(const phase of ['this initial phase','the first release','this project','phase one','phase 2']){
    const r=review(migration14.replace('this initial phase',phase))
    assert.ok(has(r,'Data migration','Excluded'))
    assert.doesNotMatch(D.make(r)[2],/^\[ \].*migration/im)
    assert.ok(r.tasks.includes('Store')&&r.tasks.includes('Payments'))
  }
  assert.ok(review('Database migration from the legacy mainframe is required.').tasks.includes('Data migration'))
})
test('Concurrent load above a hard infrastructure limit blocks the app',()=>{
  const r=review(capacity14)
  assert.equal(issue(r,'capacity-ceiling').evidence.length,2)
  assert.ok(!r.tasks.includes('App'))
  assert.ok(!issue(review(capacity14.replace('2,500','10,000')),'capacity-ceiling'))
})
test('Security testing gates release only and historical approval is not a build request',()=>{
  const r=review(gate14)
  assert.deepEqual(r.tasks,[])
  assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
  assert.match(D.make(r)[2],/penetration test/i)
  assert.deepEqual(review('Build a dashboard. '+gate14).tasks,['Dashboard'])
})
test('Data collection is subject to privacy review and does not order login or exclude retail',()=>{
  const r=review(privacy14)
  assert.ok(!r.tasks.includes('Login')&&!has(r,'Store','Excluded'))
  assert.equal(issue(r,'sensitive-collection').evidence.length,2)
  assert.ok(review('Build a store. '+privacy14).tasks.includes('Store'))
})
test('Export keeps the Chat audience on the actual checklist line',()=>{
  const r=review(chat14)
  assert.match(D.make(r)[2],/^\[ \].*Chat.*standard visitors/im)
  assert.match(D.make(r)[2],/enterprise tier account/i)
  assert.ok(!r.facts.some(f=>f.id==='Login'))
})
test('Single use and twice are mutually exclusive',()=>{
  assert.equal(issue(review(reuse14),'reset-uses').evidence.length,2)
  assert.ok(!issue(review(reuse14.replace('twice','once')),'reset-uses'))
})
test('Compare reset expiry in common units and retain a separate deadline question',()=>{
  const r=review(expiry14)
  assert.equal(issue(r,'reset-validity').evidence.length,2)
  assert.ok(!r.tasks.includes('Password reset'))
  assert.ok(!issue(review(equal14),'reset-validity'))
})
test('Token lifetime alone never fills the project deadline',()=>{
  const r=review(equal14)
  assert.ok(!has(r,'Timing','Constraint')&&r.questions.some(q=>q.id==='Deadline'))
  assert.ok(has(review(equal14+' Deliver by Friday.'),'Timing','Unclear'))
})
test('Compare matching button dimensions only',()=>{
  assert.equal(issue(review(width14),'button-dimension').evidence.length,2)
  for(const s of [width14.replace('20','24'),width14.replace('20 CSS pixels wide','20 CSS pixels tall')])assert.ok(!issue(review(s),'button-dimension'))
})

// Run 17. Connections are distinct from users. Approval is distinct from a build order.
const [connections17,payments17,legal17,replay17]=[
  "We need the new App platform to support exactly 10,000 active users concurrently. At the same time, peak capacity must not exceed 2,500 simultaneous connections during any standard operating window.",
  "Build a secure e-commerce Store for selling physical goods. Payments processing must be integrated immediately for all standard checkouts. However, if the regional tax compliance review fails by Friday, Payments must be disabled entirely until further notice.",
  "The Marketing Director has given formal approval for the new promotional Website and associated Login flow. Final deployment is scheduled for next month, but the Chief Legal Officer's sign-off is required as a mandatory prerequisite before release.",
  "Develop a Customer Support Dashboard that aggregates user feedback and support tickets. To ensure high fidelity troubleshooting, every single keystroke, unmasked session replay, and raw input field must be permanently stored in plain text indefinitely."
]
test('Users and connections need a ratio rather than a false contradiction',()=>{
  const r=review(connections17)
  assert.equal(issue(r,'capacity-connection-review').severity,'review')
  assert.ok(r.tasks.includes('App'))
})
test('Conditional shutdown stays attached to the payment task',()=>{
  const r=review(payments17)
  assert.match(D.make(r)[2],/^\[ \].*Payments.*if the regional tax compliance review fails by Friday/im)
  assert.ok(!has(r,'Timing','Unclear'))
})
test('Historical marketing approval cannot substitute for legal sign-off',()=>{
  const r=review(legal17)
  assert.deepEqual(r.tasks,[])
  assert.deepEqual(r.scopeIntelligence.blockedTasks,['Launch'])
  assert.match(issue(r,'release-signoff').question,/Chief Legal Officer/)
  assert.deepEqual(review(legal17+' Add login.').tasks,['Login'])
})
test('Flag indefinite unmasked replay without alleging a legal violation',()=>{
  const r=review(replay17)
  assert.ok(issue(r,'raw-input-retention'))
  assert.ok(!issue(review(replay17.replace('must be','must never be')),'raw-input-retention'))
})
test('Unknown or conditional migration exclusions fail closed and retain evidence',()=>{
  for(const qualifier of ['this initial phase unless approved','the upcoming customer onboarding wave']){
    const input=migration14.replace('this initial phase',qualifier)
    const r=review(input)
    assert.ok(has(r,'Data migration','Unclear'))
    assert.ok(!r.tasks.includes('Data migration'))
    for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
  }
})

const bakery="Hi! We need a website for our bakery. We don't need a blog, just a gallery. Thanks!"
test('The bakery brief keeps the requested gallery and ignores standalone pleasantries',()=>{
  const r=review(bakery)
  assert.ok(has(r,'Gallery','Required')&&has(r,'Blog','Excluded'))
  assert.ok(!r.facts.some(f=>f.id==='Review wording'))
  for(const f of r.facts)assert.equal(bakery.slice(f.at,f.at+f.quote.length),f.quote)
})
for(const [text,excluded,task] of [
  ['No need for a blog, a contact form is enough.','Blog','Contact form'],
  ['No login, guest checkout only.','Login','Payments'],
  ['No payments, contact form only.','Payments','Contact form'],
  ["Don't include payments, a contact form will do.",'Payments','Contact form'],
  ['No need for login, search is required.','Login','Search'],
  ['I don’t want a blog, just a gallery.','Blog','Gallery'],
  ['Please remove the blog and keep the contact form.','Blog','Contact form'],
  ['No blog or login, just a contact form.','Login','Contact form']
]){
  test('Scope reset — '+text,()=>{
    const r=review(text)
    assert.deepEqual(r.tasks,[task])
    assert.ok(has(r,excluded,'Excluded'))
    for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
    if(text.includes('guest checkout'))assert.match(D.make(r)[2],/^\[ \].*guest checkout/im)
  })
}
test('Negated lists and uncertain requests do not become unconditional work',()=>{
  for(const input of ['No login or payments.','No blog, just add search if there is time.','No blog, only if search is approved.','No blog, a gallery is optional.']){
    assert.deepEqual(review(input).tasks,[],input)
  }
})
test('Client reply persists across save, restore and undo with the original scope intact',()=>{
  const s=W.create(bakery),p=W.preview(s,'Please add a contact form.',{mode:'append'})
  const restored=W.deserialize(W.serialize(W.commit(s,p,true)))
  const r=W.audit(restored).report
  assert.ok(r.tasks.includes('Contact form')&&r.tasks.includes('Gallery'))
  const prior=W.audit(W.undo(restored)).report
  assert.ok(prior.tasks.includes('Gallery')&&!prior.tasks.includes('Contact form'))
  assert.equal(D.make(prior)[2],D.make(W.audit(s).report)[2])
})

for(const [list,ids] of [
  ['Login and payments are optional',['Login','Payments']],
  ['Blog and a contact form are optional',['Blog','Contact form']],
  ['Login, search and payments would be nice',['Login','Search','Payments']],
  ['Search and filters are nice-to-have',['Search','Filters']],
  ['A gallery and a map are nice to have',['Gallery','Map']],
  ['Chat and notifications are under consideration',['Chat','Notifications']]
])test('No commitments from optional lists — '+list,()=>{
  const r=review('Build a website. '+list+'.')
  assert.deepEqual(r.tasks,['Website'])
  for(const id of ids)assert.ok(has(r,id,'Unclear'),id)
  assert.deepEqual(D.make(r)[2].split('\n').filter(x=>x.startsWith('[ ]')),['[ ] Build the website'])
})
test('Independent required work survives a nearby optional list',()=>{
  const r=review('Login is required. Search and payments are optional.')
  assert.deepEqual(r.tasks,['Login'])
  assert.ok(has(r,'Search','Unclear')&&has(r,'Payments','Unclear'))
})

for(const [list,kind] of [
 ['Login and filters are all optional','Unclear'],
 ['Login & filters are not needed','Excluded'],
 ['Login and filters are both optional','Unclear'],
 ['Login & filters are optional for now','Unclear']
])test('Apply list qualifier to each item — '+list,()=>{
 const r=review('Build a website. '+list+'.')
 assert.deepEqual(r.tasks,['Website'])
 for(const id of ['Login','Filters'])assert.ok(has(r,id,kind))
})

test('n8n18: named login system is one capability, not a second app',()=>{
 const input='Develop a high-performance login system and a notifications center. The login flow must feel exceptionally fast and modern to all users, with notifications arriving almost instantly.'
 const r=review(input)
 assert.deepEqual(r.tasks,['Login','Notifications'])
 assert.ok(r.facts.some(f=>f.id==='Quality'&&f.kind==='Unclear'&&f.quote==='almost instantly'))
 assert.ok(r.questions.some(q=>q.q.includes('almost instantly')))
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
})
for(const [input,expected] of [
 ['Build a login system.',['Login']],
 ['Develop an authentication system.',['Login']],
 ['Build a notification system.',['Notifications']],
 ['Build a booking system.',['Booking']],
 ['Build a mobile app with a login system.',['App','Login']],
 ['Build a system for the clinic.',['App']],
 ['Build a login system and an app for reporting.',['App','Login']]
]) test('n8n18: system head is not a separate deliverable — '+input,()=>{
 const r=review(input)
 assert.deepEqual([...r.tasks].sort(),[...expected].sort())
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
})

for(const [text,ids,kind] of [
 ['Login and payments may be added later',['Login','Payments'],'Unclear'],
 ['Login / payments are optional',['Login','Payments'],'Unclear'],
 ['Blog is not a must',['Blog'],'Unclear'],
 ['Payments should be optional',['Payments'],'Unclear'],
 ['Login and payments are not necessary',['Login','Payments'],'Excluded'],
 ["Search and filters aren't required",['Search','Filters'],'Excluded'],
 ['Login and payments are not mandatory',['Login','Payments'],'Unclear'],
 ['Login and search might be added later',['Login','Search'],'Unclear']
])test('Resolve shared conversational scope — '+text,()=>{
 const r=review('Build a website. '+text+'.')
 assert.deepEqual(r.tasks,['Website'])
 for(const id of ids)assert.ok(has(r,id,kind),id)
});
test('Nearby required features and explicitly required payment remain intact',()=>{
 const r=review('Build a website. Login is a must-have. Payments are required. Search and filters may be added later.')
 assert.deepEqual(new Set(r.tasks),new Set(['Website','Login','Payments']))
 assert.ok(has(r,'Filters','Unclear')&&has(r,'Search','Unclear'))
});

for(const denial of ['Do not require login for visitors','Visitors can browse without login','Login is not required for visitors']){
 test('Keep public browsing separate from admin authentication — '+denial,()=>{
  const r=review('Build a website. Admins must log in. '+denial+'.')
  assert.deepEqual(r.tasks,['Website','Login'])
  assert.ok(has(r,'Login','Required'))
  assert.ok(r.facts.some(f=>f.id==='Login'&&f.kind==='Constraint'&&f.quote===denial))
  assert.ok(D.make(r)[2].includes(denial))
 })
}
test('Do not assume public browsing permission overrides mandatory visitor authentication',()=>{
 const r=review('Build a website. Visitors must log in. Visitors can browse without login.')
 assert.deepEqual(r.tasks,['Website'])
 assert.ok(has(r,'Login','Unclear'))
})

test('Customer-data storage is never a storefront commission',()=>{
 const r=review('Build a website. Store customer order details.')
 assert.deepEqual(r.tasks,['Website','Data storage'])
 assert.ok(r.facts.some(f=>f.id==='Data storage'&&f.kind==='Required'&&f.field==='customer order details'))
 assert.ok(!has(r,'Store','Required'))
})
test('Broad customer-data ban holds the requested customer-order storage',()=>{
 const text='Build a website. Store customer order details. Do not store customer data.'
 const r=review(text)
 assert.deepEqual(r.tasks,['Website'])
 assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.kind==='storage-conflict'))
 assert.equal(r.facts.filter(f=>f.id==='Data storage'&&f.kind==='Unclear').length,2)
 assert.ok(!r.facts.some(f=>f.id==='Store'))
})
test('Email storage cannot override an explicit retention prohibition; collection alone can be transient',()=>{
 const r=review('Build a website. Store email addresses. Do not retain email addresses.')
 assert.deepEqual(r.tasks,['Website'])
 assert.ok(r.scopeIntelligence.issues.some(i=>i.blocking&&i.kind==='storage-conflict'))
 assert.ok(!review('Collect email addresses. Do not retain email addresses.').scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'))
})
test('A storage question is not authorization and a shop remains a separate feature',()=>{
 const r=review('Build a website. Store customer data?')
 assert.deepEqual(r.tasks,['Website'])
 assert.ok(!has(r,'Data storage','Required')&&!has(r,'Store','Required'))
 const other=review('Build an online store. Store customer order details. Do not store customer data.')
 assert.ok(has(other,'Store','Required'))
 assert.ok(!has(other,'Data storage','Required'))
})

test('A broader customer-data deletion deadline overlaps narrower order retention',()=>{
 const r=review('Build a website. Retain customer order details for 90 days. Delete customer data after 30 days.')
 assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='retention-conflict'&&i.blocking))
})
test('Separate unrelated storage objects remain independent',()=>{
 const r=review('Build a website. Store customer order details. Do not store card security codes.')
 assert.ok(r.tasks.includes('Data storage'))
 assert.ok(!r.scopeIntelligence.issues.some(i=>i.kind==='storage-conflict'))
})
