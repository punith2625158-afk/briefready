'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const scenarios=[
 ['Gemini-discovered scope boundary','We expect the mobile application redesign to include complete native iOS and Android implementations with offline-first synchronization, noting that legacy database migration and third-party CRM integrations are strictly out of scope.', ['App'],[['Data migration','Excluded']]],
 ['qualified standalone exclusion','Build an app. Database migration is strictly out of scope.',['App'],[['Data migration','Excluded']]],
 ['postposed coordinated exclusion','Build an app. Search and chat are explicitly excluded.',['App'],[['Search','Excluded'],['Chat','Excluded']]],
 ['ordinary required coordination','Build an app with search and chat.',['App','Search','Chat'],[['Search','Required'],['Chat','Required']]],
 ['conditional coordinated exclusion','Build an app. Search and chat are excluded unless approved.',['App'],[['Search','Unclear'],['Chat','Unclear']]],
 ['affirmative migration','Build an app and implement database migration.',['App','Data migration'],[['Data migration','Required']]],
 ['Gemini second batch named source','The project scope explicitly covers the main web portal and automated notification dispatchers. Historical data migration from the legacy SQL database is strictly excluded from the current budget and timeline.',['Website','App','Notifications'],[['Data migration','Excluded']]],
 ['migration from a named source is required','Build an app. Implement data migration from the legacy SQL database.',['App','Data migration'],[['Data migration','Required']]],
 ['migration source conditional exclusion','Build an app. Data migration from the legacy SQL database is excluded unless approved.',['App'],[['Data migration','Unclear']]]
]
for(const [name,input,tasks,expected] of scenarios)test(name,()=>{
 const r=W.audit(W.create(input)).report
 assert.deepEqual(r.tasks,tasks)
 for(const [id,kind] of expected)assert.ok(r.facts.some(f=>f.id===id&&f.kind===kind))
 for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)
})
