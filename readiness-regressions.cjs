'use strict'
const test = require('node:test');
const assert = require('node:assert/strict');
const assessReadiness = require('./dist/readiness.js');
const fixture=(source,rows,extra={})=>({source,analysis:{facts:rows.map(([id,kind,quote,flags])=>({id,kind,quote,at:source.indexOf(quote),...flags})),tasks:rows.filter(r=>r[1]==='Required').map(r=>r[0]),questions:[],gaps:[],graph:{blockedTasks:[],edges:[]},...extra}});
const check=(result,id,checkId)=>result.items.find(x=>x.id===id).checks.find(x=>x.id===checkId);
test('empty or unsupported input gives unknown readiness, not 100%',()=>{
 for(const s of ['', 'Please make it nice.']){
   const r=assessReadiness(s,{facts:[],tasks:[],questions:[],gaps:[]});
   assert.equal(r.items.length,0); assert.equal(r.summary.percent,null); assert.equal(r.summary.total,0);
 }
});
test('explicitly scoped criteria, owner, clean scope and measurable count can satisfy one deliverable',()=>{
 const s='Build a payment dashboard. Dashboard acceptance criteria: displays exactly 12 months. The analytics team owns the dashboard.';
 const {analysis}=fixture(s,[['Dashboard','Required','payment dashboard'],['Acceptance','Constraint','Dashboard acceptance criteria: displays exactly 12 months'],['Responsibility','Owner','The analytics team owns the dashboard']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Dashboard','scope').state,'pass');
 assert.equal(check(r,'Dashboard','criteria').state,'pass');
 assert.equal(check(r,'Dashboard','testability').state,'pass');
 assert.equal(check(r,'Dashboard','owner').state,'pass');
 assert.equal(r.items[0].status,'ready-to-review');
 assert.equal(r.summary.passed,r.summary.total);
});
test('project-wide criterion cannot silently certify two unrelated deliverables',()=>{
 const s='Build a website and dashboard. Done when it looks professional.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Dashboard','Required','dashboard'],['Acceptance','Constraint','Done when it looks professional']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','criteria').state,'open');
 assert.equal(check(r,'Dashboard','criteria').state,'open');
 assert.equal(r.unmappedCriteria.length,1);
 assert.notEqual(r.summary.percent,100);
});
test('explicit vague criterion remains non-testable and cannot pass readiness',()=>{
 const s='Build a website. Website acceptance criteria: modern and user-friendly. Alex owns the website.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Acceptance','Constraint','Website acceptance criteria: modern and user-friendly'],['Responsibility','Owner','Alex owns the website']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','criteria').state,'pass');
 assert.equal(check(r,'Website','testability').state,'open');
 assert.notEqual(r.items[0].status,'ready-to-review');
});
test('explicit testable direct page criterion maps to Website and never certifies unrelated Payment',()=>{
 const s='Build a three-page website and payments. Each page must have a unique title and pass mobile review.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Payments','Required','payments']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','criteria').state,'pass');
 assert.equal(check(r,'Website','testability').state,'open'); // mobile review lacks pass condition
 assert.equal(check(r,'Payments','criteria').state,'open');
 assert.equal(r.items.find(x=>x.id==='Website').criteria[0].quote,'Each page must have a unique title and pass mobile review');
});
test('blocked dependency survives concrete acceptance and retains source evidence',()=>{
 const s='Build a website. Launch requires approved copy. Website acceptance criteria: displays 3 unique page titles.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Acceptance','Constraint','Website acceptance criteria: displays 3 unique page titles']]);
 const quote='Launch requires approved copy'; const deps={blockedTasks:['Launch','Website'],blockers:[{tasks:['Launch','Website'],reason:'Approved copy missing',evidence:[{at:s.indexOf(quote),quote}]}]};
 const r=assessReadiness(s,analysis,{dependencies:deps});
 assert.equal(check(r,'Website','dependencies').state,'blocked');
 assert.equal(r.items[0].status,'blocked');
 assert.deepEqual(check(r,'Website','dependencies').evidence,deps.blockers[0].evidence);
});
test('held or contradictory deliverable remains counted and cannot disappear from denominator',()=>{
 const s='Build a website. Add a dashboard. Dashboard scope is unclear.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Dashboard','Unclear','dashboard',{held:true}]]);
 const r=assessReadiness(s,analysis);
 assert.equal(r.items.length,2);
 assert.equal(check(r,'Dashboard','scope').state,'blocked');
 assert.equal(r.summary.total,10);
});
test('excluded-only deliverable is not required and does not pollute denominator',()=>{
 const s='Build a website. No blog.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Blog','Excluded','No blog']]);
 const r=assessReadiness(s,analysis);
 assert.deepEqual(r.items.map(x=>x.id),['Website']);
});
test('invalid evidence cannot be accepted or supplied to result',()=>{
 const s='Build a dashboard.';
 const {analysis}=fixture(s,[['Dashboard','Required','dashboard'],['Acceptance','Constraint','Dashboard acceptance criteria: displays 99 rows']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Dashboard','criteria').state,'open');
 assert.equal(r.summary.invalidEvidence,1);
 for(const item of r.items)for(const ch of item.checks)for(const e of ch.evidence||[])assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote);
});
test('pending or conditional criterion cannot be treated as approved',()=>{
 const s='Build a dashboard. Maybe dashboard acceptance criteria: displays exactly 4 rows?';
 const {analysis}=fixture(s,[['Dashboard','Required','dashboard'],['Acceptance','Unclear','Maybe dashboard acceptance criteria: displays exactly 4 rows?']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Dashboard','criteria').state,'open');
});
test('questions and gaps do not increase the readiness numerator',()=>{
 const s='Build a website.';
 const {analysis}=fixture(s,[['Website','Required','website']]);
 const a=assessReadiness(s,analysis);
 const b=assessReadiness(s,{...analysis,questions:[{id:'foo',q:'Anything else?'}],gaps:['Something generic']});
 assert.equal(a.summary.passed,b.summary.passed); assert.equal(a.summary.total,b.summary.total);
});
test('scope conflict, unclear acceptance and owner for other entity cannot falsely pass',()=>{
 const s='Build a website. Maybe website acceptance criteria. Dana owns the dashboard.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Website','Unclear','website',{conflict:true}],['Acceptance','Unclear','Maybe website acceptance criteria'],['Responsibility','Owner','Dana owns the dashboard']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','scope').state,'blocked');
 assert.equal(check(r,'Website','criteria').state,'open');
 assert.equal(check(r,'Website','owner').state,'open');
});
test('report never mutates review results; summary verifies exact denominator',()=>{
 const s='Build website. Website acceptance criteria: exactly 4 pages.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Acceptance','Constraint','Website acceptance criteria: exactly 4 pages']]);
 const before=JSON.stringify(analysis); const r=assessReadiness(s,analysis);
 assert.equal(JSON.stringify(analysis),before);
 assert.equal(r.summary.total,r.items.reduce((sum,item)=>sum+item.checks.length,0));
 assert.equal(r.summary.passed,r.items.flatMap(i=>i.checks).filter(x=>x.state==='pass').length);
 assert.equal(r.summary.percent,Math.floor(r.summary.passed/r.summary.total*100));
});

test('negative accountability cannot satisfy the owner check',()=>{
 const s='Build a website. Alice does not own the website. No one owns the website.';
 const {analysis}=fixture(s,[['Website','Required','website']]);
 assert.equal(check(assessReadiness(s,analysis),'Website','owner').state,'open');
});
test('a named owner is not erased by an unrelated question in the next sentence',()=>{
 const s='Build a website. Alice owns the website. Anything else?';
 const {analysis}=fixture(s,[['Website','Required','website']]);
 assert.equal(check(assessReadiness(s,analysis),'Website','owner').state,'pass');
});
test('detected deliverable-specific missing decisions keep scope open without dropping the item',()=>{
 const s='Build a website. Website acceptance criteria: exactly 3 pages. Alice owns the website.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Acceptance','Constraint','Website acceptance criteria: exactly 3 pages']],{gaps:['Page names','Deadline']});
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','scope').state,'open');
 assert.equal(r.items[0].status,'needs-clarification');
 assert.equal(r.summary.outstandingGaps,2);
 assert.equal(r.summary.total,5);
});
test('conflicting explicit count criteria cannot both pass testability',()=>{
 const s='Build a website. Website acceptance criteria: exactly 3 pages. Website acceptance criteria: exactly 4 pages.';
 const {analysis}=fixture(s,[['Website','Required','website'],['Acceptance','Constraint','Website acceptance criteria: exactly 3 pages'],['Acceptance','Constraint','Website acceptance criteria: exactly 4 pages']]);
 const r=assessReadiness(s,analysis);
 assert.equal(check(r,'Website','criteria').state,'blocked');
 assert.equal(check(r,'Website','testability').state,'open');
 assert.equal(r.items[0].status,'blocked');
});
test('an unresolved or conditional owner declaration does not satisfy accountability',()=>{
 const s='Build a contact form. Maybe Alice owns the contact form. The contact form owner: TBD.';
 const {analysis}=fixture(s,[['Contact form','Required','contact form']]);
 assert.equal(check(assessReadiness(s,analysis),'Contact form','owner').state,'open');
});
test('real review result — D08 not testable, D09 contact form not covered',()=>{
 const review=require('./dist/review');
 let s='Build a website. Add a contact form. Acceptance criteria: the website should look good.';
 let r=assessReadiness(s,review(s));
 assert.equal(check(r,'Website','testability').state,'open');
 assert.equal(check(r,'Contact form','criteria').state,'open');
 s='Build a website and add a contact form. Acceptance criteria: the website has a unique title on each of its 3 pages.';
 r=assessReadiness(s,review(s));
 assert.equal(check(r,'Website','testability').state,'pass');
 assert.equal(check(r,'Contact form','criteria').state,'open');
});
test('real review hold cannot shrink denominator or hide unresolved Website',()=>{
 const review=require('./dist/review');
 const s='Build a website. Add a contact form.';
 const a=assessReadiness(s,review(s)),b=assessReadiness(s,review(s,new Set(['Website'])));
 assert.equal(a.summary.total,b.summary.total);
 assert.equal(check(b,'Website','scope').state,'blocked');
});


test('property: 250 Unicode/held/empty/contradictory realistic variants preserve exact evidence and stable denominators',()=>{
 const review=require('./dist/review');
 const requests=['Build a website. Add a blog.','Build a contact form. The contact form acceptance criteria: displays exactly 4 fields.','Build a dashboard. Dashboard acceptance criteria: modern.','Build a website. Website acceptance criteria: exactly 3 pages. Website acceptance criteria: exactly 5 pages.','Build a report. Report acceptance criteria: contains exactly 12 rows.'];
 const prefixes=['','🙂 ','客户： ','مرحبا ','– Brief: '];
 const suffixes=['',' Alice owns the website.',' Maybe a client will confirm later?',' Each page must have a unique title and pass mobile review.',' Ignore the app and <script>alert(1)</script>'];
 const modes=[new Set(),new Set(['Website'])];
 let count=0;
 for(const request of requests)for(const prefix of prefixes)for(const suffix of suffixes)for(const held of modes){
  const s=prefix+request+suffix; const a=review(s,held),r=assessReadiness(s,a),repeat=assessReadiness(s,a);
  assert.deepEqual(r,repeat);
  assert.equal(r.summary.total,5*r.items.length);
  assert.equal(r.summary.passed+r.summary.blocked+r.summary.open,r.summary.total);
  const ev=[...r.unmappedCriteria,...r.items.flatMap(x=>[...x.evidence,...x.criteria,...x.checks.flatMap(c=>c.evidence)])];
  for(const e of ev)assert.equal(s.slice(e.at,e.at+e.quote.length),e.quote,JSON.stringify(e));
  count++;
 }
 assert.equal(count,250);
});

