const {test}=require('node:test'),assert=require('node:assert/strict'),review=require('./dist/review')
const fixtures=[
 ['A prohibited booking window does not count as availability','Build a booking page. Do not offer slots from 9 am to 5 pm. Receptionist confirms bookings.',r=>r.questions.some(q=>/which time slots/i.test(q.q))],
 ['A general contact address is not form routing','Add a contact form. For questions, contact us at client@example.com. Do not send submissions there.',r=>r.gaps.includes('Form routing')],
 ['A confirmed destination does not imply form fields','Add a contact form. Send submissions to intake@example.com.',r=>r.gaps.includes('Form fields')&&!r.gaps.includes('Form routing')],
 ['Excluded dashboard metrics and sources do not qualify','Build a dashboard. Do not use sales numbers from CSV.',r=>r.gaps.includes('Dashboard data')],
 ['A permitted booking window and its owner are recognized','Build a booking page. Clients can book 9 am to 5 pm; our receptionist confirms each booking.',r=>!r.gaps.includes('Booking flow')],
 ['A complete form specification does not provoke duplicate questions','Add a contact form that collects name and email. Send submissions to intake@example.com.',r=>!r.gaps.includes('Form routing')&&!r.gaps.includes('Form fields')&&!r.questions.some(q=>/clarify.*intake/i.test(q.q))],
 ['An explicitly named metric and source resolve the dashboard decision','Build a dashboard for revenue using data from CSV.',r=>!r.gaps.includes('Dashboard data')],
 ['A conditional booking window remains unconfirmed','Build a booking page. Clients can book 9 am to 5 pm if approved. Receptionist confirms bookings.',r=>r.gaps.includes('Booking flow')],
 ['Separately revoking the destination reopens routing','Add a contact form. Send submissions to intake@example.com. Do not send submissions there.',r=>r.gaps.includes('Form routing')],
 ['An existing metric without an authorized source prompts only for the source','Build a dashboard for revenue. Do not use CSV.',r=>r.questions.some(q=>/which data sources/i.test(q.q))],
]
for(const [name,input,check] of fixtures)test(name,()=>{const r=review(input);assert.ok(check(r),JSON.stringify(r));for(const f of r.facts)assert.equal(input.slice(f.at,f.at+f.quote.length),f.quote)})

;require('node:test')('Different explicit budgets require reconciliation',()=>{
 const r=require('./dist/review')('Build a website. Budget ₹50,000. Maximum budget ₹30,000.');
 require('node:assert/strict').ok(r.questions.some(q=>q.id==='Budget'&&/differ/.test(q.q)));
});
;require('node:test')('Equivalent budget amounts do not conflict',()=>{
 const r=require('./dist/review')('Build a website. Budget ₹50k. Budget INR 50000.');
 require('node:assert/strict').ok(!r.questions.some(q=>q.id==='Budget'&&/differ/.test(q.q)));
});

test('Different explicit final delivery dates need reconciliation',()=>{
 const r=review('Build a website. Deadline 10 January 2027. Final deadline 15 February 2027.');
 assert.ok(r.questions.some(q=>q.id==='Timing'&&/deadlines differ/.test(q.q)));
});
test('Equivalent calendar dates do not conflict',()=>{
 const r=review('Build a website. Deadline 10 January 2027. Final deadline January 10 2027.');
 assert.ok(!r.questions.some(q=>q.id==='Timing'&&/deadlines differ/.test(q.q)));
});

test('Prohibiting login removal preserves login',()=>{
 const r=review('Build a website. Do not disable login.');
 assert.ok(r.facts.some(f=>f.id==='Login'&&f.kind==='Required'));
 assert.ok(!r.facts.some(f=>f.id==='Login'&&f.kind==='Excluded'));
});

test('Explicit approval prerequisite is preserved as a constraint',()=>{
 const r=review('Build a website. Launch only after design approval.');
 assert.ok(r.facts.some(f=>f.id==='Approval dependency'&&f.kind==='Constraint'&&f.quote.includes('design approval')));
 assert.ok(r.questions.some(q=>q.id==='Approval dependency'));
});

test('Same technology requested and excluded needs reconciliation',()=>{
 const r=review('Build a website. Use WordPress. Do not use WordPress.');
 assert.ok(r.questions.some(q=>q.id==='Technology'&&/both specifies and excludes/.test(q.q)),JSON.stringify(r));
});
test('Distinct technology choices do not create a false conflict',()=>{
 const r=review('Build a website. Use React. Do not use WordPress.');
 assert.ok(!r.questions.some(q=>q.id==='Technology'&&/both specifies and excludes/.test(q.q)),JSON.stringify(r));
});

test('Engine rejects oversized and non-string inputs safely',()=>{
 for(const input of ['a'.repeat(8001),null,42,{}]){
  assert.throws(()=>review(input),RangeError);
 }
});

test('Readiness explains critical approval blockers in generated brief',()=>{
 const r=review('Build a website. Launch only after design approval.');
 const brief=require('./dist/drafts').make(r)[1];
 assert.match(brief,/Execution readiness/);assert.match(brief,/Blocked by critical decisions/);assert.match(brief,/Resolve Approval dependency/);
});

test('Approval prerequisite export includes exact evidence and source position',()=>{
 const source='Build a website. Launch only after design approval.';
 const r=review(source),f=r.facts.find(f=>f.id==='Approval dependency');
 const brief=require('./dist/drafts').make(r)[1];
 assert(brief.includes('Execution prerequisites'));assert(brief.includes('“'+f.quote+'” (source character '+(f.at+1)+')'));
});
test('Plain text checklist additions cannot appear as confirmed scope',()=>{
 const d=require('./dist/drafts');assert.match(d.section(2,'[ ] Build website\nAdd payments','[ ] Build website'),/To be confirmed · Add payments/);
});


test('cross-clause approval dependency blocks a separately requested task',()=>{
 const source='Build a website. Add checkout. Checkout only after legal approval.'
 const r=review(source)
 assert(!r.tasks.includes('Payments'),JSON.stringify(r))
 assert(r.facts.some(f=>f.id==='Payments'&&f.kind==='Unclear'&&f.dependency),JSON.stringify(r))
 assert(r.dependencies.some(d=>d.task==='Payments'&&d.prerequisite==='Checkout only after legal approval'),JSON.stringify(r))
 assert(r.questions.some(q=>q.id==='Payments'&&/Who must approve payments/i.test(q.q)),JSON.stringify(r))
})
test('dependency blocks only the referenced task',()=>{
 const r=review('Build a website. Add checkout. Checkout only after legal approval.')
 assert(r.tasks.includes('Website'));assert(!r.tasks.includes('Payments'))
})
test('dependency evidence is exported in the brief',()=>{
 const source='Build a website. Add checkout. Checkout only after legal approval.'
 const r=review(source),brief=require('./dist/drafts').make(r)[1]
 assert.match(brief,/Blocked task: Payments/);assert.match(brief,/Checkout only after legal approval/)
})

test('one task-specific approval question replaces generic rephrasing in a mixed brief',()=>{
 const source='Build a website. Add checkout. Checkout only after legal approval. Create a weekly PDF report. No login.'
 const r=review(source)
 const approval=r.questions.filter(q=>q.id==='Payments'||q.id==='Approval dependency'||q.q.includes('Checkout only after legal approval'))
 assert.deepEqual(approval.map(q=>q.id),['Payments'])
 assert.match(approval[0].q,/recorded/i)
 assert(r.gaps.includes('Report data source'))
 assert(!r.tasks.includes('Payments'))
 assert(r.dependencies.some(d=>d.task==='Payments'&&source.slice(d.at,d.at+d.prerequisite.length)===d.prerequisite))
})
test('a standalone approval stays visible alongside a separate checkout approval',()=>{
 const r=review('Build a website. Add checkout. Checkout only after legal approval. Launch only after design approval.')
 assert.deepEqual(r.questions.filter(q=>q.id==='Payments'||q.id==='Approval dependency').map(q=>q.id),['Payments','Approval dependency'])
 assert(!r.questions.some(q=>q.q.includes('Could you clarify “Launch only after design approval”')))
})
test('different approval-gated tasks keep separate owner questions',()=>{
 const r=review('Build a website. Add checkout. Add login. Checkout only after legal approval. Login only after security approval.')
 const approval=r.questions.filter(q=>['Payments','Login','Approval dependency'].includes(q.id))
 assert.deepEqual(approval.map(q=>q.id),['Payments','Login'])
 assert(!r.tasks.includes('Payments')&&!r.tasks.includes('Login'))
})

test('mandatory passive exclusions never become deliverables',()=>{
 for(const clause of ['Login must be excluded','Login must be disabled','Login shall be excluded','Login should be excluded']){
  const source='Build a website. '+clause+'.'
  const r=review(source)
  assert(r.tasks.includes('Website'));assert(!r.tasks.includes('Login'),JSON.stringify(r))
  assert(r.facts.some(f=>f.id==='Login'&&f.kind==='Excluded'&&f.quote===clause&&source.slice(f.at,f.at+f.quote.length)===f.quote),JSON.stringify(r))
 }
})
test('explicit out-of-scope wording blocks a contradicted requested task',()=>{
 for(const clause of ['Login is explicitly out of scope','Login should be excluded']){
  const source='Build a website. Add login. '+clause+'.'
  const r=review(source)
  assert(r.tasks.includes('Website'));assert(!r.tasks.includes('Login'),JSON.stringify(r))
  assert.equal(r.facts.filter(f=>f.id==='Login'&&f.conflict).length,2)
  assert(r.facts.some(f=>f.id==='Login'&&f.quote===clause&&source.slice(f.at,f.at+f.quote.length)===f.quote))
  assert(r.questions.some(q=>q.id==='Login'&&/conflict/i.test(q.q)))
 }
})
test('positive mandatory wording remains required',()=>{
 const r=review('Build a website. Login must be enabled.')
 assert(r.tasks.includes('Login'))
})

test('SMS reminder conflict preserves exact prohibition evidence and withholds only the affected task',()=>{
 for(const source of [
  'Build a website. Never send SMS. Send reminders via SMS.',
  'Build a website. Send reminders by SMS. Do not send SMS.',
  'Build a website. Send text message reminders. Never send text messages.',
  'Build a website. Send SMS reminders. Do not send SMS.'
 ]){
  const r=review(source)
  assert(r.tasks.includes('Website'));assert(!r.tasks.includes('Reminders'),JSON.stringify(r))
  assert(r.facts.some(f=>f.id==='Outbound SMS'&&f.kind==='Excluded'),JSON.stringify(r))
  assert(r.facts.some(f=>f.id==='Reminders'&&f.kind==='Unclear'&&f.conflict),JSON.stringify(r))
  assert(r.facts.every(f=>source.slice(f.at,f.at+f.quote.length)===f.quote))
  assert(r.questions.some(q=>q.id==='Reminders'&&/SMS.*Which channel is permitted/i.test(q.q)))
  const brief=require('./dist/drafts').make(r)
  assert.match(brief[1],/Outbound SMS/);assert.doesNotMatch(brief[2],/^\[ \] Reminders/m)
 }
})
test('SMS prohibition does not prohibit collecting phone numbers or an independent email reminder',()=>{
 const r=review('Build a website. Collect phone numbers. Send reminders by SMS. Never send SMS. Send reminders by email.')
 assert(r.facts.some(f=>f.id==='Contact fields'&&f.kind==='Required'&&f.field==='phone number'))
 assert(r.facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&f.quote==='Send reminders by email'))
 assert(r.facts.some(f=>f.id==='Reminders'&&f.kind==='Unclear'&&f.quote==='Send reminders by SMS'))
 const checklist=require('./dist/drafts').make(r)[2]
 assert.match(checklist,/Send reminders by email/);assert.doesNotMatch(checklist,/^\[ \].*Send reminders by SMS/m)
})
test('SMS-only alternatives remain unresolved and scoped prohibitions are not inferred globally',()=>{
 const alternative=review('Build a website. Send reminders by SMS or email. Never send SMS.')
 assert(!alternative.tasks.includes('Reminders'))
 assert(alternative.facts.some(f=>f.id==='Outbound SMS'&&f.kind==='Excluded'))
 const scoped=review('Build a website. Send reminders by SMS. Never send SMS to visitors.')
 assert(!scoped.facts.some(f=>f.id==='Outbound SMS'&&f.kind==='Excluded'))
 const positive=review('Build a website. Send reminders by SMS.')
 assert(positive.tasks.includes('Reminders'))
})
