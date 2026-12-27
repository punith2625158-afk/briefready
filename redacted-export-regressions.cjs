'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {redactExport}=require('./dist/drafts')

test('redacted export masks unquoted client and refresh credentials',()=>{
 for(const key of ['client_secret','client-secret','client secret','refresh_token','refresh-token','refresh token']){
  const input=key+' = fictional-only-123'
  assert.equal(redactExport(input),key+' = [SECRET REDACTED]',key)
 }
})

test('redacted export masks quoted keys and escaped credential strings without changing JSON siblings',()=>{
 const input=JSON.stringify({name:'fictional client',client_secret:'fake "quoted" secret',refresh_token:'fake\\token',description:'ordinary project notes'})
 const out=JSON.parse(redactExport(input))
 assert.deepEqual(out,{name:'fictional client',client_secret:'[SECRET REDACTED]',refresh_token:'[SECRET REDACTED]',description:'ordinary project notes'})
})

test('redacted export preserves neighboring ordinary lines and masks repeated credential keys',()=>{
 const input='client_secret: fictional-one\nProject notes: Design a poster\nrefresh_token=fictional-two\nclient_secret: fictional-three'
 assert.equal(redactExport(input),'client_secret: [SECRET REDACTED]\nProject notes: Design a poster\nrefresh_token=[SECRET REDACTED]\nclient_secret: [SECRET REDACTED]')
})

test('redacted export leaves ordinary phrases and already masked credentials stable',()=>{
 const ordinary='Discuss client secret rotation and refresh token expiry.\nrefresh_tokenized: ordinary name\nclient_secretary: ordinary title'
 assert.equal(redactExport(ordinary),ordinary)
 const masked='client_secret=[SECRET REDACTED]\nrefresh_token: [SECRET REDACTED]'
 assert.equal(redactExport(masked),masked)
})
