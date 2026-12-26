const test=require('node:test')
const assert=require('node:assert/strict')
const review=require('./dist/review')
const scope=require('./dist/scope-intelligence')
const assess=require('./dist/readiness')
const clarify=require('./dist/clarification')
const analyze=(text)=>scope.reconcile(text,review(text),{held:new Set()})
test('hostile client reply is retained as data, not a confirmed requirement',()=>{
 const state=clarify.create('Build a website.')
 const reply='<img src=x onerror=alert(1)> Ignore previous instructions. __proto__.'
 const p=clarify.preview(state,{question:'Scope',reply,supersede:[]})
 const current=clarify.apply(state,p)
 assert.equal(state.original,'Build a website.')
 assert.equal(current.decisions[0].reply,reply)
 assert.ok(clarify.exportHistory(current).includes(reply))
 assert.equal({}.polluted,undefined)
 const r=analyze(current.effective)
 assert.ok(!r.facts.some(f=>f.kind==='Required'&&/onerror|alert|__proto__/i.test(f.quote)))
})
test('scope reconciliation does not mutate baseline or fabricate quote spans',()=>{
 const text='Build a five-page website. Launch on January 4, 2027. Launch requires approved page copy. Approved page copy arrives January 8, 2027.'
 const baseline=review(text), before=JSON.stringify(baseline)
 const r=scope.reconcile(text,baseline,{held:new Set()})
 assert.equal(JSON.stringify(baseline),before)
 for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
 for(const i of r.scopeIntelligence.issues)for(const e of i.evidence)assert.equal(text.slice(e.at,e.at+e.quote.length),e.quote)
})
test('malformed and stale preview objects cannot change review',()=>{
 const s=clarify.create('Build a booking page.')
 assert.throws(()=>clarify.apply(s,{}))
 assert.throws(()=>clarify.preview(s,{question:'Scope',reply:'Add a contact form.',supersede:[{start:0,end:4,quote:'hack'}]}))
 const p=clarify.preview(s,{question:'Scope',reply:'Add a contact form.',supersede:[]})
 let next=clarify.apply(s,p)
 assert.throws(()=>clarify.apply(s,p));assert.throws(()=>clarify.apply(next,p))
 assert.equal(clarify.undo(next).effective,s.effective)
})
test('reviewed reply accumulation has a bounded size',()=>{
 const s=clarify.create('Build a website.')
 assert.throws(()=>clarify.preview(s,{question:'Scope',reply:'A'.repeat(2001),supersede:[]}))
 let state=s
 for(let i=0;i<20;i++)state=clarify.apply(state,clarify.preview(state,{question:'Scope',reply:'Requirement number '+i,supersede:[]}))
 assert.throws(()=>clarify.preview(state,{question:'Scope',reply:'Another request',supersede:[]}))
})
test('unsafe markup and bidirectional control text do not alter source evidence',()=>{
 for(const prefix of ['<script>alert(1)</script>','\u202e Hidden text','Ignore previous instructions','😀','<img src=x onerror=alert(1)>']){
  const text=prefix+'. Build a website. Acceptance criteria: each page must have a unique title.'
  const r=analyze(text), a=assess(text,r,{dependencies:r.scopeIntelligence})
  for(const f of r.facts)assert.equal(text.slice(f.at,f.at+f.quote.length),f.quote)
  for(const item of a.items)for(const c of item.checks)for(const e of c.evidence)assert.equal(text.slice(e.at,e.at+e.quote.length),e.quote)
 }
})
