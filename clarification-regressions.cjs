'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./dist/clarification.js')
const original='Build a three-page website. Launch on January 4, 2027. Priya will deliver approved copy January 8, 2027.'
const reply='Build a five-page website. Launch on January 10, 2027. Each page must have a unique title.'
function request(state=engine.create(original)){
 const ranges=engine.clauses(state)
 return {question:'Confirm scope and launch timing',reply,supersede:ranges.slice(0,2)}
}
test('preview is non-mutating and original words remain immutable',()=>{
 const state=engine.create(original), frozen=JSON.stringify(state)
 const candidate=engine.preview(state,request(state))
 assert.equal(JSON.stringify(state),frozen)
 assert.equal(candidate.state.original,original)
 assert.match(candidate.state.effective,/Build a five-page website/)
 assert.doesNotMatch(candidate.state.effective,/Launch on January 4/)
 assert.equal(candidate.state.decisions[0].reply,reply)
})
test('evidence mapping distinguishes unchanged source and approved reply',()=>{
 const state=engine.create(original)
 const candidate=engine.preview(state,request(state))
 const next=engine.apply(state,candidate)
 const quote='Priya will deliver approved copy January 8, 2027'
 const a=engine.locate(next,next.effective.indexOf(quote),quote)
 const b=engine.locate(next,next.effective.indexOf('five-page'),'five-page')
 assert.deepEqual(a,[{source:'original',decision:null,at:original.indexOf(quote),quote}])
 assert.deepEqual(b,[{source:'reply',decision:1,at:reply.indexOf('five-page'),quote:'five-page'}])
})
test('apply once; stale previews and double application rejected',()=>{
 const state=engine.create(original), candidate=engine.preview(state,request(state))
 const next=engine.apply(state,candidate)
 assert.throws(()=>engine.apply(next,candidate),/stale/i)
 assert.throws(()=>engine.preview(next,{question:'Retry',reply,supersede:[]}),/already/i)
 assert.throws(()=>engine.apply(state,{...candidate,state:{...candidate.state,effective:'forged'}}),/invalid/i)
})
test('undo restores original scope and invalidates old preview',()=>{
 const state=engine.create(original), candidate=engine.preview(state,request(state))
 const next=engine.apply(state,candidate)
 const undone=engine.undo(next)
 assert.equal(undone.original,original)
 assert.equal(undone.effective,original)
 assert.equal(undone.decisions.length,0)
 assert.throws(()=>engine.apply(undone,candidate),/stale/i)
})
test('reject invalid or partial evidence supersession',()=>{
 const state=engine.create(original)
 assert.throws(()=>engine.preview(state,{...request(state),supersede:[{start:0,end:5,quote:'Build'}]}),/clause/i)
 assert.throws(()=>engine.preview(state,{...request(state),supersede:[{...request(state).supersede[0],quote:'forged'}]}),/clause/i)
})
test('append without a confirmed supersession never deletes contradictory original evidence',()=>{
 const state=engine.create(original)
 const candidate=engine.preview(state,{question:'Confirm launch',reply:'Launch on January 10, 2027.',supersede:[]})
 assert.ok(candidate.state.effective.includes('January 4, 2027'))
 assert.ok(candidate.state.effective.includes('January 10, 2027'))
})
test('bounds and no meaningless reply',()=>{
 const state=engine.create(original)
 assert.throws(()=>engine.preview(state,{question:'Confirm',reply:'   ',supersede:[]}),/reply/i)
 assert.throws(()=>engine.preview(state,{question:'Confirm',reply:'a'.repeat(2001),supersede:[]}),/2,000/i)
 assert.throws(()=>engine.preview(engine.create('a'.repeat(7999)),{question:'Confirm',reply:'yes',supersede:[]}),/8,000/i)
})
test('export includes entire original reply and exact replaced evidence, and excludes undone replies',()=>{
 const state=engine.create(original)
 const next=engine.apply(state,engine.preview(state,request(state)))
 const exported=engine.exportHistory(next)
 assert.ok(exported.includes(reply))
 assert.ok(exported.includes('Build a three-page website.'))
 assert.ok(exported.includes('Launch on January 4, 2027.'))
 assert.ok(exported.includes('Confirm scope and launch timing'))
 assert.equal(engine.exportHistory(engine.undo(next)),'')
})
