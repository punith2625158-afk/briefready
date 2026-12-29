'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const W=require('./dist/workflow.js')
const cases=[
  [
    "separate report and export",
    "Build a dashboard. Include a report generation module and CSV export. Do not build payments.",
    [
      "Dashboard",
      "Report",
      "Export"
    ],
    [
      "Payments"
    ]
  ],
  [
    "explicit booking without login",
    "Build a booking website for visitors. Login is excluded. Payments are excluded.",
    [
      "Booking",
      "Website"
    ],
    [
      "Login",
      "Payments"
    ]
  ],
  [
    "separate app and notifications",
    "Build a mobile app. Add weekly notifications. Do not implement chat.",
    [
      "App",
      "Notifications"
    ],
    [
      "Chat"
    ]
  ],
  [
    "migration excluded despite context",
    "Build a dashboard. Existing data migration was completed last year. Do not perform data migration.",
    [
      "Dashboard"
    ],
    [
      "Data migration"
    ]
  ],
  [
    "independent search and upload",
    "Build a website with search and file upload. Do not add a store.",
    [
      "Website",
      "Search",
      "File upload"
    ],
    [
      "Store"
    ]
  ],
  [
    "documentation and report",
    "Build a report generation module. Include documentation. Payments are out of scope.",
    [
      "Report",
      "Documentation"
    ],
    [
      "Payments"
    ]
  ]
]
for(const [name,input,required,excluded] of cases){
 test('final judge challenge: '+name,()=>{
  const r=W.audit(W.create(input)).report
  for(const task of required) assert.ok(r.tasks.includes(task),'missing explicit task: '+task)
  for(const task of excluded) assert.ok(!r.tasks.includes(task),'excluded task present: '+task)
 })
}
