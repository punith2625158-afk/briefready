'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const W=require('./dist/workflow.js'),P=require('./dist/acceptance-planner.js')
for(const [phrase,expected] of [["exactly 2.5 rows","clarify"],["at least 20.2 users","clarify"],["exactly 20.0 rows","ready"],["at least 20 rows","ready"],["at least 100 requests per second","clarify"],["within 2.5 seconds","ready"]])test('Planner count/rate precision: '+phrase,()=>{
 const s='Build a dashboard. Dashboard acceptance: display '+phrase+'.'
 const a=W.audit(W.create(s)),t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0]
 assert.equal(t.status,expected)
 assert.equal(a.eff.text.slice(t.source.at,t.source.at+t.source.quote.length),t.source.quote)
 if(expected==='clarify'){assert.deepEqual(P.boundaryCases(t),[]);assert.equal(P.evaluate(t,'20'),null)}
 else assert.ok(P.boundaryCases(t).length>0)
 if(/2\.5 rows|20\.2 users/.test(phrase))assert.ok(t.missing.some(x=>/whole.number/.test(x)))
})
test('Opposed acceptance wording blocks every proposed test and restores after undo',()=>{
 const s=W.create('Add a gallery. Gallery acceptance: display a confirmation message. Gallery acceptance: never display a confirmation message.')
 const a=W.audit(s),q=a.report.questions.find(x=>x.decision?.task==='Gallery')
 assert.ok(q)
 assert.ok(P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks.every(t=>t.status==='clarify'))
 const clause=W.clauses(a.eff).find(e=>e.quote.includes('never display'))
 const p=W.preview(s,'Gallery acceptance: display a confirmation message.',{mode:'clause',clause,questionId:q.id})
 const accepted=W.commit(s,p),b=W.audit(accepted)
 assert.ok(P.plan(b.eff.text,b.report.acceptanceReadiness)[0].checks.every(t=>t.status==='manual'))
 const c=W.audit(W.undo(accepted))
 assert.ok(P.plan(c.eff.text,c.report.acceptanceReadiness)[0].checks.every(t=>t.status==='clarify'))
})


// Real workflow inputs: a valid threshold is not a verdict on other conditions.
for(const phrase of [
 'display at least 20 rows with unique IDs',
 'display at least 20 rows for admins',
 'display at least 20 rows when filtered',
 'display at least 20 rows each hour',
 'display at least 20.0000000001 rows',
 'display exactly 20 rows maximum',
 'achieve at least 95% uptime',
 'display at least 20 rows without duplicates',
 'display at least 20 requests/second',
 'display at least 20 rows (excluding archived)',
 'display at least 20 rows monthly',
 'display at least 20 rows only during business hours'
])test('Context must be clarified: '+phrase,()=>{
 const source='Build a dashboard. Dashboard acceptance: '+phrase+'.';
 const a=W.audit(W.create(source)),t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0];
 assert.equal(t.status,'clarify');
 assert.ok(t.missing.length>0);
 assert.equal(P.evaluate(t,'20'),null);
 assert.deepEqual(P.boundaryCases(t),[]);
});
for(const phrase of ['show no more than 20 rows','display at least 20 columns','display exactly 20 rows','display under 20 characters'])test('Supported standalone count: '+phrase,()=>{
 const a=W.audit(W.create('Build a dashboard. Dashboard acceptance: '+phrase+'.'));
 const t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0];
 assert.equal(t.status,'ready');
 assert.ok(P.boundaryCases(t).length);
 assert.equal(P.evaluate(t,'19.5'),null);
});
test('Historical observations are compact and not current records',()=>{
 const a=W.audit(W.create('Build a dashboard. Dashboard acceptance: display at least 20 rows.'));
 const t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0];
 const record={key:P.recordKey(a.eff.text,t),actual:'20',evidence:'Observed rows'};
 const archived=P.archiveRecord(record);
 assert.deepEqual(archived,{deliverable:'Dashboard',quote:t.source.quote,actual:'20',evidence:'Observed rows'});
 assert.deepEqual(P.restoreArchive([archived]),[archived]);
 assert.equal('bound' in archived,false);
 for(const bad of [null,{},[{...archived,actual:' '}],[{...archived,quote:1}],Array(101).fill(archived)])assert.throws(()=>P.restoreArchive(bad),/Invalid historical/);
 assert.throws(()=>P.archiveRecord({...record,key:'malformed'}),/Invalid historical/);
});
test('Malformed comparator values fail closed without throwing',()=>{
 for(const bound of [{value:20,operator:'>=',unit:'rows'},{value:'20.5',operator:'>=',unit:'rows'},{value:'20',operator:'!=',unit:'rows'},{value:'20',operator:'>=',unit:'unknown'}]){
  const t={status:'ready',bound};
  assert.equal(P.evaluate(t,'20'),null);
  assert.deepEqual(P.boundaryCases(t),[]);
 }
});


test('A valid long escaped request can restore its own acceptance observation',()=>{
 const source='Build a dashboard. Dashboard acceptance: display at least 20 rows.\n'+Array.from({length:20},()=>String.fromCharCode(1).repeat(200)).join('\n');
 const a=W.audit(W.create(source)),t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0];
 assert.equal(t.status,'ready');
 const record={key:P.recordKey(a.eff.text,t),actual:'20',evidence:'Recorded count'};
 assert.ok(record.key.length>20000);
 assert.deepEqual(P.restoreRecords(a.eff.text,a.report.acceptanceReadiness,[record]),[record]);
 assert.throws(()=>P.restoreRecords(a.eff.text,a.report.acceptanceReadiness,[{...record,key:'x'.repeat(120001)}]),/Invalid acceptance observations/);
});

test('Every supported comparator handles equality and both sides independently',()=>{
 const cases={'<=':[true,true,false],'<':[true,false,false],'>=':[false,true,true],'>':[false,false,true],'=':[false,true,false]};
 for(const [operator,expected] of Object.entries(cases)){
  const t={status:'ready',bound:{unit:'rows',operator,value:'20'}};
  assert.deepEqual(['19','20','21'].map(a=>P.evaluate(t,a)),expected,operator);
  assert.deepEqual(P.boundaryCases(t),['19.0','20.0','21.0'].map((actual,i)=>({actual,expected:expected[i]})));
 }
});
test('Fractional elapsed-time boundaries use exact decimal arithmetic',()=>{
 const t={status:'ready',bound:{unit:'seconds',operator:'<=',value:'0.123456789'}};
 assert.deepEqual(P.boundaryCases(t),[
  {actual:'0.123456788',expected:true},
  {actual:'0.123456789',expected:true},
  {actual:'0.12345679',expected:false}
 ]);
 assert.equal(P.evaluate(t,' 0.123456789 '),true);
 for(const value of [0.123456789,'-1','1e-1','0.1234567891','Infinity',''])assert.equal(P.evaluate(t,value),null);
 const zero={status:'ready',bound:{unit:'rows',operator:'<=',value:'0'}};
 assert.deepEqual(P.boundaryCases(zero),[{actual:'0.0',expected:true},{actual:'1.0',expected:false}]);
});
test('External evidence must match exact source offsets and specified criteria',()=>{
 const quote='Dashboard acceptance: display exactly 20 rows';
 const item={id:'Dashboard',checks:[],criteria:[{at:0,quote,state:'specified',testable:true}]};
 for(const at of [-1,0.5,'0',1]){
  assert.deepEqual(P.plan(quote,{items:[{...item,criteria:[{...item.criteria[0],at}]}]})[0].checks,[]);
 }
 for(const patch of [{state:'unclear'},{testable:false}]){
  const t=P.plan(quote,{items:[{...item,criteria:[{...item.criteria[0],...patch}]}]})[0].checks[0];
  assert.equal(t.status,'clarify');assert.equal(t.bound,null);assert.equal(P.evaluate(t,'20'),null);
 }
 assert.deepEqual(P.plan(null,{items:[item]}),[]);
 assert.deepEqual(P.plan(quote,{}),[]);
});
test('Saved observation limits, trimming and stale records are independently checked',()=>{
 const source='Build a dashboard. Dashboard acceptance: display exactly 20 rows.';
 const a=W.audit(W.create(source)),assessment=a.report.acceptanceReadiness;
 const t=P.plan(a.eff.text,assessment)[0].checks[0];
 const r={key:P.recordKey(a.eff.text,t),actual:'20',evidence:'Observed count'};
 for(const rows of [null,{},[null],[{...r,key:1}],[{...r,actual:20}],[{...r,evidence:20}],
  [{...r,actual:'1'.repeat(121)}],[{...r,evidence:'x'.repeat(1001)}],Array(101).fill(r)]){
  assert.throws(()=>P.restoreRecords(a.eff.text,assessment,rows),/Invalid acceptance/);
 }
 assert.deepEqual(P.restoreRecords(a.eff.text,assessment,[{...r,actual:' 20 ',evidence:' Observed count '}]),[r]);
 assert.deepEqual(P.restoreRecords(a.eff.text,assessment,[{...r,key:'stale'}]),[]);
 const archived=P.archiveRecord(r);
 assert.deepEqual(P.restoreArchive([{...archived,outcome:true,verified:true}]),[archived]);
 for(const [field,max] of [['deliverable',200],['quote',8000],['actual',120],['evidence',1000]]){
  for(const v of [null,'',' ','x'.repeat(max+1)])assert.throws(()=>P.restoreArchive([{...archived,[field]:v}]),/Invalid historical/);
 }
 for(const key of ['{}','[]',JSON.stringify([source,'[]',t.status,t.bound,t.missing]),JSON.stringify(['other source',t.id,t.status,t.bound,t.missing])]){
  assert.throws(()=>P.archiveRecord({...r,key}),/Invalid historical/);
 }
});
for(const phrase of ['display exactly -1 rows','display at most +20 rows','display at least .5 seconds','display less than 0 rows','display under 0 seconds','reject requests containing more than 20 rows','lock accounts after at least 3 attempts']){
 test('Do not turn an unsupported threshold or behavior trigger into a numeric verdict: '+phrase,()=>{
  const a=W.audit(W.create('Build a dashboard. Dashboard acceptance: '+phrase+'.'));
  const t=P.plan(a.eff.text,a.report.acceptanceReadiness)[0].checks[0];
  assert.equal(t.status,'clarify');assert.ok(t.missing.length);assert.deepEqual(P.boundaryCases(t),[]);assert.equal(P.evaluate(t,'20'),null);
 });
}

test('Valid planner units accept both singular and plural and reject embedded units',()=>{
 for(const unit of ['ms','millisecond','milliseconds','second','seconds','minute','minutes','hour','hours','day','days','user','users','record','records','item','items','page','pages','row','rows','column','columns','character','characters','attempt','attempts','request','requests']){
  const t={status:'ready',bound:{unit,operator:'=',value:'20'}};
  assert.equal(P.evaluate(t,'20'),true,unit);
 }
 for(const bound of [null,{}, {unit:['rows'],operator:'=',value:'20'},{unit:'arows',operator:'=',value:'20'},{unit:'rows/day',operator:'=',value:'20'},{unit:'rows',operator:'',value:'20'}]){
  const t={status:'ready',bound};
  assert.equal(P.evaluate(t,'20'),null);assert.deepEqual(P.boundaryCases(t),[]);
 }
 for(const t of [undefined,null,{}, {status:'manual'},{status:'clarify',bound:{unit:'rows',operator:'=',value:'20'}}]){
  assert.equal(P.evaluate(t,'20'),null);assert.deepEqual(P.boundaryCases(t),[]);
 }
});
test('One measurement alone must not conceal another condition',()=>{
 const inputs=[
  ['display at least 20 rows and highlight errors','Confirm each condition'],
  ['display at least 20 rows, at most 30 columns','Confirm each condition'],
  ['display at least 95%','Define the percentage'],
  ['consume at most 20 MiB','Confirm a supported unit'],
  ['load within 2 seconds','Measurement start and end'],
  ['respond within 2 seconds','Measurement start and end'],
  ['display exactly 2.5 rows','Confirm a whole-number']
 ];
 for(const [phrase,message] of inputs){
  const quote='Dashboard acceptance: '+phrase;
  const t=P.plan(quote,{items:[{id:'Dashboard',criteria:[{at:0,quote,state:'specified',testable:true}]}]})[0].checks[0];
  assert.equal(t.status,'clarify',phrase);
  assert.ok(t.missing.some(s=>s.startsWith(message)),phrase);
  if(phrase.startsWith('load')||phrase.startsWith('respond'))assert.deepEqual(t.missing,['Measurement start and end','Device and network','Representative data volume','Cache conditions']);
  assert.equal(t.verification,'not-tested');
 }
 assert.deepEqual(P.plan('anything',{items:[{id:'Dashboard'}]}),[{deliverable:'Dashboard',checks:[],coverage:'no-mapped-criteria'}]);
 const quote='Dashboard acceptance: show a confirmation message';
 const p=P.plan(quote,{items:[{id:'Dashboard',criteria:[{at:0,quote,state:'specified',testable:true}]}]})[0];
 assert.equal(p.coverage,'criteria-present');
 assert.equal(p.checks[0].status,'manual');
 assert.equal(p.checks[0].expected,quote);
});
test('Exact observation size limits and browser registration preserve their contracts',()=>{
 const quote='Dashboard acceptance: display exactly 20 rows';
 const source=quote+' '.repeat(8000-quote.length);
 const assessment={items:[{id:'Dashboard',checks:[],criteria:[{at:0,quote,state:'specified',testable:true}]}]};
 const t=P.plan(source,assessment)[0].checks[0],r={key:P.recordKey(source,t),actual:'0'.repeat(118)+'20',evidence:'x'.repeat(1000)};
 // Long textual numeric observations are not supported, but manual observations can reach the limit.
 assert.throws(()=>P.restoreRecords(source,assessment,[r]),/Invalid acceptance/);
 const a={deliverable:'x'.repeat(200),quote:'x'.repeat(8000),actual:'x'.repeat(120),evidence:'x'.repeat(1000)};
 assert.deepEqual(P.restoreArchive(Array(100).fill(a)),Array(100).fill(a));
 const archive=P.archiveRecord({...r,actual:'20'});
 assert.equal(archive.quote,quote);
 assert.throws(()=>P.archiveRecord({...r,key:JSON.stringify([source+' ',t.id,t.status,t.bound,t.missing])}),/Invalid historical/);
 assert.deepEqual(P.restoreRecords(source,assessment,[{key:'x'.repeat(120000),actual:'x'.repeat(120),evidence:'x'.repeat(1000)}]),[]);
 const fs=require('node:fs'),vm=require('node:vm'),context=vm.createContext({});
 vm.runInContext(fs.readFileSync(require.resolve('./dist/readiness.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(require.resolve('./dist/acceptance-planner.js'),'utf8'),context);
 assert.equal(typeof context.AcceptanceTestPlanner.evaluate,'function');
 assert.equal(context.AcceptanceTestPlanner.evaluate(t,'20'),true);
});

test('Imported observations cannot bypass an active clarification requirement',()=>{
 const quote='Dashboard acceptance: display at least 20 rows when filtered';
 const assessment={items:[{id:'Dashboard',criteria:[{at:0,quote,state:'specified',testable:true}]}]};
 const t=P.plan(quote,assessment)[0].checks[0];
 assert.equal(t.status,'clarify');
 const r={key:P.recordKey(quote,t),actual:'20',evidence:'Observed'};
 assert.throws(()=>P.restoreRecords(quote,assessment,[r]),/Invalid acceptance/);
});
test('One hundred unique manual observations are supported without promoting stale verdicts',()=>{
 const quotes=Array.from({length:100},(_,i)=>'Dashboard acceptance: show confirmation message '+i);
 const source=quotes.join('\n');
 let at=0;
 const criteria=quotes.map(quote=>{const criterion={at,quote,state:'specified',testable:true};at+=quote.length+1;return criterion});
 const assessment={items:[{id:'Dashboard',criteria}]};
 const checks=P.plan(source,assessment)[0].checks;
 assert.equal(checks.length,100);
 assert.ok(checks.every(t=>t.status==='manual'));
 const records=checks.map(t=>({key:P.recordKey(source,t),actual:'x'.repeat(120),evidence:'x'.repeat(1000)}));
 assert.deepEqual(P.restoreRecords(source,assessment,records.map(r=>({...r,verified:true}))),records);
 assert.throws(()=>P.restoreRecords(source,assessment,[...records,records[0]]),/Invalid acceptance/);
});
test('Manual notes retain full evidence, deduplicate surrounding whitespace, and ignore empty criteria',()=>{
 const quote='Dashboard acceptance: show a confirmation message',padded=' '+quote+' ';
 const source=quote+'\n'+padded;
 const criteria=[{at:0,quote,state:'specified',testable:true},{at:quote.length+1,quote:padded,state:'specified',testable:true},{at:0,quote:'',state:'specified',testable:true},{at:0,quote:42,state:'specified',testable:true}];
 const p=P.plan(source,{items:[{id:'Dashboard',criteria}]})[0];
 assert.equal(p.checks.length,1);assert.equal(p.checks[0].source.quote,quote);
 assert.deepEqual(P.plan(source,undefined),[]);
 const record={key:P.recordKey(source,p.checks[0]),actual:'   observed   ',evidence:'   proof   '};
 assert.deepEqual(P.restoreRecords(source,{items:[{id:'Dashboard',criteria}]},[record]),[{...record,actual:'observed',evidence:'proof'}]);
});
