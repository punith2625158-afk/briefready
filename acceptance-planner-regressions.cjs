'use strict';
const assert=require('node:assert/strict');
const {plan,evaluate,boundaryCases,restoreRecords}=require('./dist/acceptance-planner.js');
const q='Dashboard acceptance: display at least 20 rows';
const source='Dashboard acceptance: display at least 20 users';
const item={id:'Dashboard',checks:[],criteria:[{at:0,quote:source,state:'specified',testable:true}]};
const t=plan(source,{items:[item]})[0].checks[0];
assert.equal(t.status,'ready');
assert.equal(evaluate(t,'19'),false);
assert.equal(evaluate(t,'20'),true);
assert.equal(evaluate(t,'20.000000001'),null);
assert.equal(evaluate(t,'NaN'),null);
assert.deepEqual(boundaryCases(t).map(x=>x.expected),[false,true,true]);
assert.equal(plan(q,{items:[item]})[0].checks.length,0);
assert.equal(plan(source,{items:[{...item,checks:[{state:'blocked'}]}]})[0].checks[0].status,'clarify');
assert.equal(plan(source,{items:[{...item,criteria:[...item.criteria,...item.criteria]}]})[0].checks.length,1);
for(const quote of ['Dashboard acceptance: display at least 20 users and at most 30 users','Dashboard acceptance: display at least 20 users if approved']){
 const check=plan(quote,{items:[{...item,criteria:[{at:0,quote,state:'specified',testable:true}]}]})[0].checks[0];
 assert.equal(check.status,'clarify');
 assert.deepEqual(boundaryCases(check),[]);
}
console.log('Acceptance planner focused assertions passed');

// Import must enforce the same invariants as recording an observation.
const assessment={items:[item]};
const key=JSON.stringify([source,t.id,t.status,t.bound,t.missing]);
const valid={key,actual:'20',evidence:'Observed in test'};
assert.deepEqual(restoreRecords(source,assessment,[valid]),[valid]);
for(const records of [
 [{...valid,actual:'not a number'}],
 [{...valid,actual:'20.1'}],
 [{...valid,actual:' '}],
 [{...valid,evidence:' '}],
 [valid,{...valid,actual:'19'}]
])assert.throws(()=>restoreRecords(source,assessment,records),/Invalid acceptance observations/);
assert.deepEqual(restoreRecords(source,assessment,[{...valid,key:'old-criterion'}]),[]);
