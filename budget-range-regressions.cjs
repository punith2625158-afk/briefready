const test = require('node:test')
const assert = require('node:assert/strict')
const review = require('./dist/integrated-review.js')

function evaluate(request, conflict, expectedCount){
  const source='Build a website. '+request
  const result=review(source)
  const budgets=result.facts.filter(f=>f.id==='Budget')
  const issues=result.scopeIntelligence.issues.filter(i=>i.kind==='budget-conflict')
  assert.equal(issues.length,conflict?1:0)
  assert.equal(budgets.length,expectedCount)
  if(conflict){
    assert.ok(result.scopeIntelligence.blockedTasks.includes('Budget'))
    assert.ok(budgets.every(f=>f.kind==='Unclear'&&f.conflict))
    assert.ok(issues.every(i=>i.evidence.every(e=>source.slice(e.at,e.at+e.quote.length)===e.quote)))
  }else{
    assert.ok(budgets.every(f=>f.kind==='Constraint'))
    assert.ok(!result.conflicts.some(c=>c.type==='Budget'))
  }
  assert.ok(budgets.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
}
test('One clause with contradictory minimum and maximum is blocked',()=>evaluate('Budget must be at least $2000 and at most $1000.',true,1))
test('Reversed order bounds remain conjunctive',()=>evaluate('Budget is at most USD 1000 and at least USD 2000.',true,1))
test('Closed range conflicts with higher minimum',()=>evaluate('Budget must be between $1000 and $2000. Budget must be at least $3000.',true,2))
test('Closed range conflicts with exact total outside range',()=>evaluate('Budget is $1200. Total budget is between $1000 and $1100.',true,2))
test('Compatible range and exact amount do not conflict',()=>evaluate('Budget must be at least $1000 and at most $2000. Budget is $1500.',false,2))
test('Compatible boundary equals minimum',()=>evaluate('Total budget is between $1000 and $2000. Budget is $1000.',false,2))
test('Compatible boundary equals maximum',()=>evaluate('Total budget is between $1000 and $2000. Budget is $2000.',false,2))
test('Supported k notation normalizes with full currency amounts',()=>evaluate('Budget is between USD 1k and USD 2k. Budget must be at least USD 2100.',true,2))
test('Unrelated monthly budget is not compared with exact overall budget',()=>evaluate('Budget is $3000. Monthly budget is $1000.',false,2))
test('Mixed budget currencies are not asserted contradictory',()=>{
  const source='Build a website. Budget is between USD 1000 and INR 2000.'
  const report=review(source)
  assert.ok(!report.scopeIntelligence.issues.some(i=>i.kind==='budget-conflict'))
})
test('Multiple equally valid bounds and exact repeated amount stay compatible',()=>evaluate('Budget is at least INR 1000 and at most INR 2000. Budget is INR 1500.',false,2))
test('Combined rule carries two parsed endpoints on one evidence-backed fact',()=>{
  const source='Build a website. Budget is between USD 1000 and USD 2000.'
  const f=review(source).facts.find(f=>f.id==='Budget')
  assert.deepEqual(f.bounds,[{amount:1000,mode:'minimum'},{amount:2000,mode:'maximum'}])
  assert.equal(source.slice(f.at,f.at+f.quote.length),f.quote)
})
test('A conditional budget range is not promoted by the new rule',()=>{
  const source='Build a website. If approved, budget is between $1000 and $2000.'
  const report=review(source)
  assert.ok(!report.scopeIntelligence.refinements.some(r=>r.type==='budget'))
})
test('Contradictory range must block even when both endpoints appear in one quote',()=>evaluate('Budget is between USD 2000 and USD 1000.',true,1))
test('Every explicit bound in three-way budget conjunction is accounted for',()=>evaluate('Budget is at least $1000 and at most $2000 and at least $3000.',true,1))
test('Three compatible explicit bounds do not create a conflict',()=>evaluate('Budget is at least $1000 and at most $2000 and at least $1500.',false,1))
test('Four explicit constraints retain all applicable bounds on the source clause',()=>{
  const source='Build a website. Budget is at least $1000 and at most $3000 and at least $1500 and at most $2500.'
  const f=review(source).facts.find(f=>f.id==='Budget')
  assert.equal(f.bounds.length,4)
  assert.equal(f.kind,'Constraint')
})
test('Legacy contradictory exact-versus-minimum budget also creates a modern blocker',()=>evaluate('Budget is exactly ₹1000. Budget must be at least ₹1250.',true,2))
test('Reversing exact and min order still blocks',()=>evaluate('Budget must be at least ₹1250. Budget is exactly ₹1000.',true,2))
test('Exact amount meeting minimum remains compatible',()=>evaluate('Budget is exactly ₹1500. Budget must be at least ₹1250.',false,2))
test('Exact amount meeting minimum boundary remains compatible',()=>evaluate('Budget is exactly ₹1250. Budget must be at least ₹1250.',false,2))
test('Single currency conflict holds only total budget, not independent monthly budget',()=>{
  const source='Build a website. Budget is exactly ₹1000. Budget must be at least ₹1250. Monthly budget is ₹2000.'
  const report=review(source)
  assert.ok(report.scopeIntelligence.issues.some(i=>i.kind==='budget-conflict'))
  assert.equal(report.facts.find(f=>f.id==='Budget'&&f.quote.startsWith('Monthly')).kind,'Constraint')
})
