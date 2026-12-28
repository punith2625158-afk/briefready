'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),review=require('./dist/integrated-review')
const cases=[
['booking-role-conflict','Build a booking app. Only staff may create bookings. Customers must be able to create their own bookings.',true],
['booking-role-conflict','Build a booking app. Only staff may create bookings. Staff must be able to create their own bookings.',false],
['booking-role-conflict','Build a booking app. Only staff may create bookings. Customers must be able to view their own bookings.',false],
['local-data-conflict','Build a dashboard. No data may leave the device. Send all analytics data to our cloud.',true],
['local-data-conflict','Build a dashboard. No data may leave the device. Fetch public analytics data from our cloud.',false],
['local-data-conflict','Build a dashboard. No data may leave the device. Send all analytics data to our cloud?',false],
['offline-runtime-conflict','Build an app. It must work offline. All user actions must require an active network connection.',true],
['offline-runtime-conflict','Build an app. It must work offline. Some user actions must require an active network connection.',false],
['retention-conflict','Build a mobile app. All records should be kept for no more than 30 days. Retain records for 90 days.',true],
['retention-conflict','Build a mobile app. All records should be kept for no more than 30 days. Retain records for 7 days.',false],
['retention-conflict','Build a mobile app. All records should be kept for no more than 30 days. Retain order history for 90 days.',false],
['dashboard-access-conflict','Build a dashboard. Access must be limited to managers. Allow all staff to access the dashboard.',true],
['dashboard-access-conflict','Build a dashboard. Access must be limited to managers. Allow managers to access the dashboard.',false],
['dashboard-access-conflict','Build a dashboard. Access must be limited to managers. Allow all staff to access the help page.',false],
['dashboard-access-conflict','Build a dashboard and a website. Access must be limited to managers. Allow all staff to access the dashboard.',false]
]
for(const [kind,source,expected] of cases)test(kind+' / '+expected+' / '+source,()=>{
 const r=review(source),issues=r.scopeIntelligence.issues.filter(i=>i.kind===kind&&i.blocking)
 assert.equal(issues.length>0,expected)
 for(const i of issues)for(const e of i.evidence)assert.equal(source.slice(e.at,e.at+e.quote.length),e.quote)
})
