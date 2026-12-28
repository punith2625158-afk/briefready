'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const run=s=>W.audit(W.create(s)).report
function exact(s,r){
 for(const e of [...r.facts,...r.scopeIntelligence.issues.flatMap(i=>i.evidence),...r.scopeIntelligence.edges.flatMap(i=>i.evidence)]){
  assert.ok(Number.isSafeInteger(e.at));assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote)
 }
}
function yes(s,kind,blocked){
 const r=run(s),i=r.scopeIntelligence.issues.find(x=>x.kind===kind)
 assert.ok(i,kind);for(const t of blocked||[])assert.ok(r.scopeIntelligence.blockedTasks.includes(t),t)
 exact(s,r);return r
}
function no(s,kind){
 const r=run(s);assert.ok(!r.scopeIntelligence.issues.some(x=>x.kind===kind),kind);exact(s,r);return r
}
test('named capacity bounds at the same launch are incompatible',()=>{
 const r=yes('🚀 Build an app. The app must support exactly 500 concurrent users at launch. The app must support at most 250 concurrent users at launch.','capacity-bounds-conflict',['App'])
 assert.ok(r.facts.filter(f=>f.id==='Capacity').every(f=>f.kind==='Unclear'));assert.ok(!r.tasks.includes('App'))
})
test('compatible min and max capacity do not conflict',()=>{
 const r=no('Build an app. The app must support at least 250 concurrent users at launch. The app must support at most 500 concurrent users at launch.','capacity-bounds-conflict')
 assert.equal(r.facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint').length,2);assert.ok(r.tasks.includes('App'))
})
test('pilot and public launch capacity are different stages',()=>{
 const r=no('We need the new iOS app to support up to 50 concurrent users during the initial pilot phase. However, the system architecture must handle a minimum of 500 concurrent users from day one of the public launch.','capacity-bounds-conflict')
 assert.equal(r.facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint').length,2)
})
test('same subject different explicit stages do not conflict',()=>no('Build an app. The app must support at most 50 concurrent users during the pilot phase. The app must support at least 500 concurrent users at public launch.','capacity-bounds-conflict'))
test('distinct systems and units are not conflated',()=>no('Build an app. The app must support at least 500 concurrent users. The API must support at most 250 concurrent users.','capacity-bounds-conflict'))
test('a conditional capacity limit is not an unconditional constraint',()=>no('Build an app. The app must support at least 500 concurrent users. The app must support at most 250 concurrent users if degraded.','capacity-bounds-conflict'))
test('kickoff-relative weeks and calendar days are normalized',()=>yes('Build a data pipeline. The data pipeline must be completed within 3 weeks from kickoff. The data pipeline must take at least 30 calendar days from kickoff.','duration-bounds-conflict',['Data pipeline']))
test('equal calendar duration is feasible',()=>no('Build a data pipeline. The data pipeline must be completed within 3 weeks from kickoff. The data pipeline must take at least 21 calendar days from kickoff.','duration-bounds-conflict'))
test('business-day duration is not converted without a calendar',()=>no('Build a data pipeline. The data pipeline must be completed within 3 weeks from kickoff. The data pipeline must take at least 15 business days from kickoff.','duration-bounds-conflict'))
test('privacy boundary holds search without claiming impossibility',()=>{
 const r=yes('Build a search feature. No plaintext user data may be stored on disk. Customer support agents must be able to search all historical user messages.','privacy-search-boundary',['Search'])
 assert.ok(r.facts.some(f=>f.id==='Privacy'&&f.kind==='Constraint'));assert.ok(r.facts.some(f=>f.id==='Search'&&f.kind==='Unclear'))
 assert.ok(!r.facts.some(f=>f.id==='Search'&&f.kind==='Excluded'))
})
test('compound zero-knowledge request retains the application but holds search',()=>{
 const r=yes('The application must maintain strict zero-knowledge privacy where no plaintext user data is ever stored on disk, while simultaneously providing real-time full-text search indexing across all historical user messages for customer support agents.','privacy-search-boundary',['Search'])
 assert.ok(r.tasks.includes('App'));assert.ok(!r.facts.some(f=>f.id==='Search'&&f.kind==='Excluded'))
})
test('conditional and denied search mentions are not asserted',()=>no('Build an app. No plaintext user data may be stored on disk. Customer support agents must not search all historical user messages.','privacy-search-boundary'))
test('chat retention is a policy, not a new chat deliverable',()=>{
 const r=yes('Build a search feature. We do not store any personally identifiable information. We require full chat history retention for three years.','privacy-retention-boundary',['Data storage'])
 assert.ok(!r.tasks.includes('Chat'));assert.ok(r.facts.some(f=>f.id==='Retention'&&f.kind==='Constraint'))
})
test('redacted history does not trigger the full-history boundary rule',()=>no('Build an app. We do not store any personally identifiable information. Retain redacted chat history for three years.','privacy-retention-boundary'))
test('availability target and explicit conditional waiver are both retained',()=>{
 const r=yes('Build an API. The API must be available 99.9% of the time. However, if cloud provider outages exceed monthly quotas, availability guarantees are waived.','availability-exception')
 assert.ok(r.facts.some(f=>f.id==='Availability'&&f.kind==='Constraint'));assert.ok(r.facts.some(f=>f.id==='Availability exception'))
 assert.ok(r.tasks.includes('App'))
})
test('invalid availability percentage is not a confirmed target',()=>{
 const r=yes('Build an API. The API must be available 101% of the time.','availability-invalid')
 assert.ok(r.facts.some(f=>f.id==='Availability'&&f.kind==='Unclear'&&!f.conflict))
})
test('refresh exception is not an API build or a delivery deadline',()=>{
 const r=yes('Build a dashboard. The dashboard must refresh every second. If the third-party banking API rate limit is exceeded, these updates may be paused for up to four hours without notice.','refresh-exception')
 assert.deepEqual(r.tasks,['Dashboard']);assert.ok(r.facts.some(f=>f.id==='Refresh exception'&&f.kind==='Constraint'))
 assert.ok(!r.facts.some(f=>f.id==='Timing'))
})
test('opposed named decision authority is not silently decided',()=>{
 const r=yes('Build checkout. The Product Lead approved checkout. The Legal Compliance Director rejected checkout.','stakeholder-disagreement',['Payments'])
 assert.ok(!r.tasks.includes('Payments'))
})
test('disjoint named decisions do not manufacture a contradiction',()=>no('Build a store. The Product Lead approved checkout. The Legal Compliance Director rejected chat.','stakeholder-disagreement'))
test('two-factor release prerequisite does not imply conflict or block unrelated build',()=>{
 const r=yes('Build a store. The Product Lead has approved checkout. The Legal Compliance Director insists that two-factor authentication must be added before we can release the store module to production.','release-feature-prerequisite',['Launch'])
 assert.ok(!r.scopeIntelligence.issues.some(i=>i.kind==='stakeholder-disagreement'))
 assert.ok(r.tasks.includes('Store'));assert.ok(r.tasks.includes('Login'));assert.ok(!r.tasks.includes('Payments'))
})
test('exact live case: reporting updates and external rate-limit pause',()=>{
 const r=yes('The client dashboard must include real-time financial reporting updates every second. If the third-party banking API rate limit is exceeded, these updates may be paused for up to four hours without notice.','refresh-exception')
 assert.deepEqual(r.tasks,['Dashboard'])
})
test('exact live case: passive approval is not a build order and release prerequisite is pending',()=>{
 const r=yes('The checkout workflow is fully approved by the Product Lead. Nevertheless, the Legal Compliance Director insists that two-factor authentication must be added before we can release the store module to production.','release-feature-prerequisite',['Launch'])
 assert.ok(!r.tasks.includes('Payments'));assert.ok(r.tasks.includes('Login'))
})
test('exact live case: joined privacy policy and full chat retention',()=>{
 const r=yes('The AI search engine will index all uploaded enterprise documents, analyzing internal employee chatter and meeting transcripts to improve relevance. We do not store any personal identifiable information, but we require full chat history retention for three years.','privacy-retention-boundary',['Data storage'])
 assert.ok(!r.tasks.includes('Chat'));assert.ok(r.tasks.includes('Search'))
})
test('exact live case: vague acceptance does not commission a new system',()=>{
 const r=yes('The new file upload module must be fast, intuitive, and extremely reliable for all enterprise clients. Acceptance will be granted once everyone agrees the system feels smooth during daily operations.','subjective-acceptance')
 assert.deepEqual(r.tasks,['File upload']);assert.ok(r.facts.some(f=>f.id==='Acceptance'&&f.kind==='Unclear'))
})
test('connections and users remain different measures, but the discrepancy is reviewed',()=>{
 const r=yes('We need the new SaaS dashboard to support exactly 500 concurrent users at launch. Our current infrastructure budget restricts peak concurrency capacity to a maximum of 250 simultaneous connections.','capacity-connection-review')
 assert.ok(!r.scopeIntelligence.issues.some(i=>i.kind==='capacity-bounds-conflict'))
 assert.ok(r.tasks.includes('Dashboard'));assert.ok(r.facts.some(f=>f.id==='Connection capacity'&&f.kind==='Constraint'))
})
