'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const cases=[
 ['actual n8n phase exclusion','The project includes a comprehensive Store and secure Payments module. Database migration from the legacy mainframe is explicitly out of scope for this initial phase.','Excluded',false],
 ['named source project-scope exclusion','The new store platform must include automated file upload capabilities for product images. Database migration from the legacy system is explicitly excluded from the current project scope.','Excluded',false],
 ['named source later release exclusion','Build an app. Data migration from the archive is out of scope for the first release.','Excluded',false],
 ['conditional exception remains unresolved','Build an app. Database migration from the legacy mainframe is explicitly out of scope for this initial phase unless approved.','Unclear',false],
 ['required migration remains work','Build an app. Implement database migration from the legacy mainframe.','Required',true],
 ['plain source exclusion remains excluded','Build an app. Database migration from the legacy SQL database is excluded from the current budget and timeline.','Excluded',false],
 ['required unrelated file uploads survive','Build a store with file uploads. Database migration from the legacy mainframe is explicitly out of scope for this initial phase.','Excluded',false]
]
for(const [name,input,kind,required] of cases)test(name,()=>{
 const r=W.audit(W.create(input)).report
 assert.equal(r.tasks.includes('Data migration'),required)
 assert.ok(r.facts.some(f=>f.id==='Data migration'&&f.kind===kind),JSON.stringify(r.facts))
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
 if(name==='required unrelated file uploads survive')assert.ok(r.tasks.includes('File upload')&&r.tasks.includes('Store'))
})
