'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const code=fs.readFileSync(process.env.BRIEFREADY_ADAPTER||require.resolve('./dist/integrated-review.js'),'utf8')

// Inject module outputs at the browser adapter boundary. This tests defensive
// integrity, not whether the real classifier emits malformed offsets.
function run(source,facts,items=[],questions=[]){
 const report={facts,questions,gaps:[],scopeIntelligence:{issues:[],blockers:[],blockedTasks:[]},semanticGraph:{nodes:[],edges:[]}}
 const context=vm.createContext({review:()=>report,BriefReadyScopeIntelligence:{reconcile:()=>report},assessReadiness:()=>({items})})
 vm.runInContext(code,context)
 return context.reviewProject(source)
}
const paths=[
 {name:'input responsibility',quote:'Client provides copy',check:(source,e)=>run(source,[{id:'Responsibility',kind:'Owner',role:'input',...e}]).readiness.inputResponsibilities.entries.length===1},
 {name:'legacy release gate',quote:'Launch requires approval',check:(source,e)=>run(source,[{id:'Approval dependency',kind:'Constraint',...e}],[],[{id:'Approval dependency',q:'Approve?',w:9}]).scopeIntelligence.issues.length===1},
 {name:'acceptance promotion',quote:'Page loads in 2 seconds',check:(source,e)=>run(source,[{id:'Review wording',kind:'Unclear',...e}],[{id:'Website',label:'Website',criteria:[{...e,state:'specified',testable:true}],checks:[{id:'criteria',state:'pass'}]}]).facts[0].id==='Acceptance'},
 {name:'delivery owner promotion',quote:'Alice owns website delivery',check:(source,e)=>run(source,[{id:'Review wording',kind:'Unclear',...e}],[{id:'Website',label:'Website',criteria:[],checks:[{id:'owner',state:'pass',evidence:[e]}]}]).facts[0].kind==='Owner'}
]
for(const {name,quote,check} of paths){
 const source='💡 '+quote+'!'
 const at=source.indexOf(quote)
 const cases=[
  ['valid UTF-16 offset',at,quote,true],
  ['negative slice alias',at-source.length,quote,false],
  ['fractional slice alias',at+0.1,quote,false],
  ['numeric string slice alias',String(at),quote,false],
  ['wrong occurrence',0,quote,false],
  ['out of bounds',source.length,quote,false],
  ['unsafe integer',Number.MAX_SAFE_INTEGER+1,quote,false],
  ['NaN',NaN,quote,false]
 ]
 for(const [label,offset,text,expected] of cases)test(name+': '+label,()=>assert.equal(check(source,{at:offset,quote:text}),expected))
 test(name+': valid first-character offset',()=>assert.equal(check(quote+'!',{at:0,quote}),true))
 test(name+': valid repeated quote at second occurrence',()=>assert.equal(check(quote+'; '+quote,{at:quote.length+2,quote}),true))
}
