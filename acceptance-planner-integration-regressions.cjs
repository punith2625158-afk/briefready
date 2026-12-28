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
