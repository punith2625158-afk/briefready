const test=require('node:test'), assert=require('node:assert/strict'), review=require('./dist/review');
const factList=r=>r.facts.filter(f=>f.id==='Contact fields').map(f=>[f.field,f.kind]);
const check=(name,s,expected,fn=()=>{})=>test(name,()=>{
 const r=review(s);
 assert.deepEqual(factList(r),expected);
 for(const f of r.facts) assert.equal(s.slice(f.at,f.at+f.quote.length),f.quote);
 fn(r);
});
check('Different fields are compatible', 'Add a contact form. Record name. Never collect phone numbers.', [['name','Required'],['phone number','Excluded']],r=>{
 assert(r.tasks.includes('Contact fields'));
 assert(r.questions.some(x=>x.q==='Where should form submissions go?'));
 assert(!r.questions.some(x=>x.q.includes('conflicts')));
});
check('Only the conflicting field is downgraded', 'Collect names and email addresses. Never collect email.', [['name','Required'],['email address','Unclear'],['email address','Unclear']],r=>{
 assert(r.tasks.includes('Contact fields'));
 assert(r.questions.some(x=>x.q.includes('conflicts on email address')));
});
check('Collection does not authorize outbound email', 'Collect name and email. Never send email.', [['name','Required'],['email address','Required']],r=>{
 assert(r.facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'));
 assert(!r.tasks.includes('Outbound email'));
});
check('Phone and mobile variants refer to the same decision', 'Never collect phone numbers. Record mobile number.', [['phone number','Unclear'],['phone number','Unclear']],r=>{
 assert(!r.tasks.includes('Contact fields'));
});
check('Mixed collection clauses split at an explicit second command', 'Add a contact form. Record name and never collect phone numbers.', [['name','Required'],['phone number','Excluded']]);
check('Email address is not inferred from an unrelated footer', 'Add a contact form. Put support@example.com in the footer.', [],r=>assert(r.questions.some(q=>q.q.startsWith('Which fields'))));
test('An existing dashboard is not a new deliverable',()=>{
 const r=review('Our sales dashboard already exists. Add search. Do not import CSV files for this release.');
 assert(!r.tasks.includes('Dashboard'));
 assert(r.tasks.includes('Search'));
});
test('Known booking owner is not re-asked when slots are excluded',()=>{
 const r=review('Build a booking page. The front desk confirms bookings. Do not offer slots from 9 am to 5 pm.');
 assert(r.questions.some(q=>q.q==='Which time slots should be available?'));
 assert(!r.questions.some(q=>/who confirms/i.test(q.q)));
});
test('A form routing email address is not a feature mention',()=>{
 const r=review('Add a contact form. Send submissions to bookings@example.com.');
 assert(!r.facts.some(f=>f.id==='Booking'));
 assert(!r.gaps.includes('Form routing'));
});

check('Sensitive card collection is explicitly excluded', 'Collect name. No card number.', [['name','Required'],['card number','Excluded']]);
test('Written zero page count requires clarification',()=>{
 const r=review('Build a website with zero pages.');
 assert(r.facts.some(f=>f.id==='Pages'&&f.kind==='Unclear'));
});

check('Sensitive exclusions survive intervening unrelated requirements', 'Collect name. Add a dashboard. No card numbers.', [['name','Required'],['card number','Excluded']]);
