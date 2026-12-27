'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const D=require('./dist/drafts.js')

const synthetic='DEMO_ONLY_SECRET_1234567890'
const aliases=['AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY','AWS_SESSION_TOKEN','OPENAI_API_KEY','ANTHROPIC_API_KEY','GOOGLE_API_KEY','GITHUB_TOKEN','GH_TOKEN','VERCEL_TOKEN','STRIPE_SECRET_KEY']
for(const key of aliases){
 test('redacted export masks '+key+' without dropping a sibling field',()=>{
  assert.equal(D.redactExport(key+'='+synthetic+' MODE=staging'),key+'=[SECRET REDACTED] MODE=staging')
 })
}
test('mask quoted environment config values while preserving the key and sibling',()=>{
 assert.equal(D.redactExport('{"OPENAI_API_KEY":"DEMO_ONLY_\\\"quoted\\\"_VALUE","MODE":"test"}'),'{"OPENAI_API_KEY":"[SECRET REDACTED]","MODE":"test"}')
})
test('credential-name mention and empty assignment stay meaningful',()=>{
 const text='OPENAI_API_KEY is required.\nOPENAI_API_KEY=\nMODE=staging'
 assert.equal(D.redactExport(text),text)
})
test('mask HTTP credentials at localhost and retain the destination',()=>{
 assert.equal(D.redactExport('https://demo:'+synthetic+'@localhost:8443/archive?mode=demo'),'https://[USERINFO REDACTED]@localhost:8443/archive?mode=demo')
})
test('mask percent-encoded HTTP userinfo before email matching',()=>{
 assert.equal(D.redactExport('http://demo%40example.test:'+synthetic+'@service.example.test/path'),'http://[USERINFO REDACTED]@service.example.test/path')
})
test('mask username-only userinfo without assuming a password',()=>{
 assert.equal(D.redactExport('https://demo@localhost/archive'),'https://[USERINFO REDACTED]@localhost/archive')
})
test('public URLs and ordinary field mentions remain unchanged',()=>{
 const text='https://example.test/path?mode=public\nAWS_SECRET_ACCESS_KEY is a configuration field.'
 assert.equal(D.redactExport(text),text)
})
test('maximum request-length URL with no credentials remains intact',()=>{
 const text='https://'+ 'a'.repeat(7987)+'/path'
 assert.equal(text.length,8000)
 assert.equal(D.redactExport(text),text)
})
test('mask all HTTP userinfo before the final raw @',()=>{
 assert.equal(D.redactExport('https://demo:DEMO_ONLY_SECRET@extra@localhost/archive'),'https://[USERINFO REDACTED]@localhost/archive')
})
test('already-redacted format is not changed by a second redaction',()=>{
 const text='OPENAI_API_KEY=[SECRET REDACTED] MODE=staging https://[USERINFO REDACTED]@localhost/path'
 assert.equal(D.redactExport(text),text)
})
