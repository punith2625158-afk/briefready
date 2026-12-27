'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const cases=[
 {
  "label": "passive approval before starting",
  "source": "Build a website. Add login. Login must be approved by the client before work begins.",
  "blocked": [
   "Login"
  ],
  "scope": [
   "Website"
  ],
  "gate": "Login must be approved by the client before work begins"
 },
 {
  "label": "passive approval propagates through explicit dependencies",
  "source": "Build a website. Add login. Login shall be approved by the client before implementation starts. Add notifications. Notifications depend on login.",
  "blocked": [
   "Login",
   "Notifications"
  ],
  "scope": [
   "Website"
  ],
  "gate": "Login shall be approved by the client before implementation starts"
 },
 {
  "label": "equivalent active voice",
  "source": "Build a website. Add login. The client must approve login before work begins.",
  "blocked": [
   "Login"
  ],
  "scope": [
   "Website"
  ],
  "gate": "The client must approve login before work begins"
 },
 {
  "label": "stated matching approval",
  "source": "Build a website. Add login. Login must be approved by the client before development starts. The client has already approved login.",
  "blocked": [],
  "scope": [
   "Website",
   "Login"
  ]
 },
 {
  "label": "another approver is not evidence",
  "source": "Build a website. Add login. Login must be approved by the client before work begins. The project manager has approved login.",
  "blocked": [
   "Login"
  ],
  "scope": [
   "Website"
  ],
  "gate": "Login must be approved by the client before work begins"
 },
 {
  "label": "gate alone is not a commission",
  "source": "Build a website. Login must be approved by the client before work begins.",
  "blocked": [],
  "scope": [
   "Website"
  ]
 },
 {
  "label": "question does not establish gate",
  "source": "Build a website. Add login. Login must be approved by the client before work begins?",
  "blocked": [],
  "scope": [
   "Website",
   "Login"
  ]
 },
 {
  "label": "conditional unrelated discussion not explicit gate",
  "source": "Build a website. Add login. Maybe login must be approved by the client before work begins.",
  "blocked": [],
  "scope": [
   "Website",
   "Login"
  ]
 },
 {
  "label": "active approval with Notifications depend on login",
  "source": "Build a website. Add login. The client must approve login before work begins. Add notifications. Notifications depend on login.",
  "blocked": [
   "Login",
   "Notifications"
  ],
  "scope": [
   "Website"
  ],
  "gate": "The client must approve login before work begins"
 },
 {
  "label": "active approval with Notifications depends on login",
  "source": "Build a website. Add login. The client must approve login before work begins. Add notifications. Notifications depends on login.",
  "blocked": [
   "Login",
   "Notifications"
  ],
  "scope": [
   "Website"
  ],
  "gate": "The client must approve login before work begins"
 },
 {
  "label": "active approval with Notifications need login",
  "source": "Build a website. Add login. The client must approve login before work begins. Add notifications. Notifications need login.",
  "blocked": [
   "Login",
   "Notifications"
  ],
  "scope": [
   "Website"
  ],
  "gate": "The client must approve login before work begins"
 },
 {
  "label": "active approval with Notifications require login",
  "source": "Build a website. Add login. The client must approve login before work begins. Add notifications. Notifications require login.",
  "blocked": [
   "Login",
   "Notifications"
  ],
  "scope": [
   "Website"
  ],
  "gate": "The client must approve login before work begins"
 },
 {
  "label": "revoked approval stays blocked",
  "source": "Build a website. Add login. Login must be approved by the client before work begins. The client has not yet approved login.",
  "blocked": [
   "Login"
  ],
  "scope": [
   "Website"
  ],
  "gate": "Login must be approved by the client before work begins"
 },
 {
  "label": "question is not a dependency assertion",
  "source": "Build a website. Add login. The client must approve login before work begins. Add notifications. Notifications depend on login?",
  "blocked": [
   "Login"
  ],
  "scope": [
   "Website",
   "Notifications"
  ],
  "gate": "The client must approve login before work begins",
  "noDependency": true
 }
]
for(const c of cases)test(c.label,()=>{
 const r=W.audit(W.create(c.source)).report
 assert.deepEqual([...r.scopeIntelligence.blockedTasks].sort(),[...c.blocked].sort())
 assert.deepEqual([...r.tasks].sort(),[...c.scope].sort())
 if(c.gate)assert.ok(r.scopeIntelligence.issues.some(i=>i.kind==='approval-pending'&&i.evidence.some(e=>e.quote===c.gate&&c.source.slice(e.at,e.at+e.quote.length)===e.quote)))
 if(c.blocked.includes('Notifications'))assert.ok(r.scopeIntelligence.inference.some(i=>i.task==='Notifications'&&i.path.join('>')==='Notifications>Login'&&i.evidence.every(e=>c.source.slice(e.at,e.at+e.quote.length)===e.quote)))
 if(c.noDependency)assert.ok(!r.scopeIntelligence.edges.some(e=>e.task==='Notifications'&&e.requires==='Login'))
})
