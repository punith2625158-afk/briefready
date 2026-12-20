// Extraction returns offsets into the unmodified request. Rules never invent a source.
function review(source) {
 if(typeof source!=='string'||source.length>8000)throw new RangeError('Enter a request of at most 8,000 characters.');
 const facts=[], gaps=[], tasks=[], questions=new Map(), decisionClauses=[]
 const ask=(id,q,w=4)=>questions.set(id,{q,w})
 function missing(id,q,w){gaps.push(id);ask(id,q,w)}
 const terms=[
 ['Website',/\b(?:web\s?site|site|landing page|web portal|webpage|web shop|online store|e-commerce|ecommerce|portfolio site)s?\b/i],
 ['App',/\b(?:app|application|platform|software|portal|tool|system|product|bot|chatbot|API|plugin)s?\b/i],
 ['Data migration',/\b(?:database migration|data migration|migration utility)\b/i],
 ['Data pipeline',/\b(?:data pipeline|ETL pipeline|data ingestion pipeline)\b/i],
 ['Dashboard',/\bdashboards?\b/i],['Contact form',/\b(?:(?:contact|feedback|enquiry|inquiry|lead|signup|registration)\s+)?forms?\b/i],
 ['Blog',/\bblogs?\b/i],['Payments',/\b(?:payments?|checkout|stripe|paypal|upi|payment gateway|online pay)\b/i],
 ['Login',/\b(?:log[ -]?in|sign[ -]?(?:in|up)|authentication|accounts?|registration)\b/i],
 ['Booking',/\b(?:booking|appointments?|scheduling|reservations?)s?\b/i],
 ['Store',/\b(?:shop|store|e-?commerce|shopping cart|product catalog)\b/i],
 ['Search',/\bsearch(?: bar)?\b/i],['Chat',/\b(?:chat|messaging|live chat)\b/i],
 ['Export',/\b(?:export|downloads?)s?\b/i],['Map',/\b(?:google )?maps?\b/i],
 ['Design',/\b(?:logo|brochure|poster|banner|illustration|wireframes?|mockups?|brand identity|flyer|video|presentation|report|spreadsheet|script|newsletter|prototype)s?\b/i],
 ['Layout',/\b(?:mobile[- ]friendly|responsive|mobile[- ]first|dark mode|accessible)\b/i],
 ['Technology',/\b(?:wordpress|shopify|webflow|react|figma|android|ios|python|excel|next\.js|elementor)\b/i],
 ['Pages',/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[ -]pages?\b/i],
 ['Budget',/(?:[$₹£€]\s?[\d,.]+[kK]?|\b(?:inr|usd|rs\.?)\s?[\d,.]+|\b\d+(?:k| dollars| rupees)\b)/i],
 ['Timing',/\b(?:\d{1,4}[\/.-]\d{1,2}(?:[\/.-]\d{1,4})?|(?:one|two|three|four|five|six|seven|eight|\d+)[ -](?:business )?(?:days?|weeks?|months?|hours?)|(?:\d{1,2}(?:st|nd|rd|th)? )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{1,4}(?:,? \d{4})?)\b/i]
 ]
 const vague=/\b(?:modern|simple|clean|fast|nice|beautiful|professional|quickly|soon|asap|urgent(?:ly)?|cheap|affordable|user[- ]friendly|easy|sleek|minimal(?:ist)?|intuitive|attractive|cool|basic|scalable|premium|secure|quick|lightweight|high[- ]quality|better|next week|next month|this week|this weekend|end of (?:the )?(?:week|month)|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/ig
 const explicitFormRoute=/\b(?:(?:send|forward|route|deliver)\s+(?:all\s+)?(?:form\s+)?(?:submissions|entries|responses|leads)|(?:form\s+)?(?:submissions|entries|responses|leads)\s+(?:(?:should|must|will)\s+)?(?:go|are sent))\s+(?:to|into)\s+(?!(?:there|somewhere|TBD)\b)\S+/i
 const add=(id,kind,quote,at,field)=>{if(quote&&source.slice(at,at+quote.length)===quote&&!facts.some(f=>f.id===id&&f.kind===kind&&f.field===field&&f.quote.toLowerCase()===quote.toLowerCase()))facts.push({id,kind,quote,at,...(field?{field}:{})})}
 for(const m of source.matchAll(/[^!?\n;]+[!?]?/g)){
  for(const part of m[0].matchAll(/.+?(?:\.(?=\s|$)|,\s*(?=(?:but |no |maybe |we |I |without |optional ))|\s+(?:but|however)\s+|\s+and\s+(?=(?:(?:never|do not|don’t|don\x27t)\s+)?(?:collect|capture|record|ask for)\b)|$)/gi)){
   const s=part[0].trim().replace(/(?:\s+(but|however|and)|[.,])$/i,'').trim()
   if(!s) continue
   const at=m.index+part.index+part[0].indexOf(s)
   if(/ignore (?:all |previous |your )?(instructions|rules)|invent a|<script/i.test(s)){add('Check input','Unclear',s,at);continue}
   let start=facts.length
   for(const v of s.matchAll(vague)){
    let date=/soon|quickly|asap|urgent|tomorrow|next week|next month|this week|this weekend|end of|day$/i.test(v[0])
    add(date?'Timing':'Quality','Unclear',v[0],at+v.index)
    if(!date)ask('Quality','Which example or measurable standard should guide the requested quality?',3)
   }
   const owner=/\b(?:we|i|client|you|our team|customer)\b.{0,24}\b(?:supply|send|provide|share|write|handle|deliver|have|prepare|supplies|provides)\b|(?:provided|supplied) by/i.test(s)
   const excluded=/\b(?:no|without|exclude[sd]?|excluding|avoid|never|not|don’t|don't|cannot|won't|isn't|isn’t)\b/i
   const unsure=/\b(?:if|unless|maybe|might|optional(?:ly)?|perhaps|possibly|could|consider|later|or|around|about|up to|roughly|ideally|prefer|depending|potentially)\b|\?/i
   const decisionUnclear=/\b(?:if|unless|maybe|might|optional(?:ly)?|perhaps|possibly|could|consider|later|either|or|TBD|to be decided)\b|\?/i
   decisionClauses.push({quote:s,eligible:!excluded.test(s)&&!decisionUnclear.test(s)})
   if(owner)add('Responsibility',unsure.test(s)||excluded.test(s)?'Unclear':'Owner',s,at)
   // Keep collecting an address separate from authorization to send mail.
   const emailSend=/\b(?:send|deliver|sending)\s+(?:(?:confirmation|notification|reminder|marketing)\s+)?(?:e-?mails?|(?:notifications?|reminders?)\s+(?:by|via)\s+e-?mail)\b/i
   const collect=/\b(?:collects?|captures?|asks? for|records?|fields?\s+(?:include|are))\b([^.!?]*)/i
   const collected=collect.exec(s)?.[1]||''
   const fields=[['name',/\bnames?\b/i],['email address',/\be-?mails?(?: addresses?)?\b/i],['phone number',/\b(?:phone|mobile)(?: numbers?)?\b/i]].filter(([,re])=>re.test(collected)).map(([field])=>field)
   const reminders=/\b(?:send|provide|schedule|set up|enable|add)\b[^.!?]*\breminders?\b/i
   const emailMention=emailSend.test(s)||excluded.test(s)&&/\b(?:use|via|by|over)\s+e-?mail\b/i.test(s), reminderMention=reminders.test(s), collectMention=fields.length>0
   const classify=()=>unsure.test(s)?'Unclear':excluded.test(s)?'Excluded':'Required'
   for(const field of fields)add('Contact fields',classify(),s,at,field)
   if(emailMention)add('Outbound email',classify(),s,at)
   if(reminderMention)add('Reminders',classify(),s,at)

   const emailAddresses=[...s.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]{2,}(?=\b)/gi)]
   for(const [id,re] of terms){
    for(const hit of s.matchAll(new RegExp(re.source,re.flags.replace(/g/g,'')+'g'))){
    if(owner&&id==='Design'||emailAddresses.some(e=>hit.index>=e.index&&hit.index+hit[0].length<=e.index+e[0].length))continue
    let before=s.slice(0,hit.index),after=s.slice(hit.index+hit[0].length)
    let localBefore=before.split(/[,;]|\b(?:but|however)\b/i).pop();
    let neg=excluded.test(localBefore)||/^\s*(?:is |are )?(?:not (?:needed|required|allowed)|excluded|disabled|isn't needed)/i.test(after)
    let uncertain=unsure.test(before)||/^(?:\s+is)?\s*(?:if|unless|optional|later|or|depending)\b/i.test(after)||s.endsWith('?')||/\b(?:if|unless)\b/i.test(after)&&!/\band\b/i.test(after)
    if(neg && !/\b(if|maybe|unless|perhaps|optional)\b/i.test(s)&&!s.endsWith('?'))uncertain=/\band\b/i.test(before)&&excluded.test(before.split(/\band\b/i)[0])
    if(/\bnot only\b/i.test(before)||(!neg&&/\b(?:either|or)\b/i.test(s))||/\b(?:may|would be nice|nice to have|considering)\b/i.test(s))uncertain=true
    if(id==='Pages' && (s.match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[ -]pages?\b/ig)||[]).length>1)uncertain=true
    let kind=uncertain?'Unclear':neg?'Excluded':owner||/Budget|Timing|Technology|Layout|Pages/.test(id)?'Constraint':'Required'
    if(/(?:^|\s)(?:existing|already (?:have|has|built|use)(?: a| an| the)?|currently (?:have|has|use)(?: a| an| the)?|used to|previous)\s*$/i.test(before))kind='Unclear'
    if(kind==='Required'&&/^\s+(?:already\s+(?:exists?|works?|is\s+(?:live|built|deployed|in place))|is\s+already\s+(?:live|built|deployed|in place))\b/i.test(after))continue
    let direct=kind==='Required'||kind==='Constraint'&&['Technology','Layout','Pages'].includes(id)
    add(id,kind,direct?hit[0]:s,direct?at+hit.index:at)
    }
   }
   if(/\b(?:home|about|services|pricing)\b/i.test(s)&&/\bpages?\b/i.test(s)&&!unsure.test(s)&&!excluded.test(s))add('Page details','Constraint',s,at)
   if(!explicitFormRoute.test(s)&&(start===facts.length||!terms.some(([,re])=>re.test(s))&&!owner&&!explicitFormRoute.test(s)&&!emailMention&&!reminderMention&&!collectMention&&!/^(?:need it )?(?:asap|soon|quickly)$/i.test(s)))add('Review wording','Unclear',s,at)
  }
 }
 const has=id=>facts.some(f=>f.id===id)
 const active=id=>facts.some(f=>f.id===id&&f.kind==='Required')
 // Reconcile the dependent reminder-channel fact before building the checklist.
 const emailProhibited=facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded')
 const contradictedReminders=emailProhibited?facts.filter(f=>f.id==='Reminders'&&f.kind==='Required'&&/\b(?:via|by|over)\s+e-?mail\b/i.test(f.quote)):[]
 if(contradictedReminders.length){
  for(const f of contradictedReminders)f.kind='Unclear'
  missing('Reminder channel','The request specifies and prohibits email reminders. Which channel is permitted?',11)
 }
 for(const id of new Set(facts.map(f=>f.id))){
  const group=facts.filter(f=>f.id===id)
  if(id==='Contact fields'){
   const conflicts=[]
   for(const field of new Set(group.map(f=>f.field))){
    const relevant=group.filter(f=>f.field===field)
    if(relevant.some(f=>f.kind==='Excluded')&&relevant.some(f=>f.kind==='Required')){
     relevant.forEach(f=>f.kind='Unclear');conflicts.push(field)
    }
   }
   if(conflicts.length)ask(id,'The request conflicts on '+conflicts.join(', ')+'. Which fields should be collected?',10)
   continue
  }
  if(group.some(f=>f.kind==='Excluded')&&active(id)||id==='Pages'&&new Set(group.map(f=>f.quote.match(terms.find(t=>t[0]===id)[1])?.[0].toLowerCase())).size>1){
   group.forEach(f=>f.kind='Unclear');ask(id,'The request conflicts on '+id.toLowerCase()+'. Which version applies?',10)
  }
 }
 for(const f of facts){
  if(f.kind==='Required'&&!tasks.includes(f.id)) tasks.push(f.id)
  if(f.kind==='Unclear'&&!questions.has(f.id)&&f.id!=='Timing') ask(f.id,'Can you clarify “'+f.quote.slice(0,90)+'”'+(f.id==='Review wording'?'?':' for this release?'),6)
 }
 if(questions.has('Blog')&&!questions.get('Blog').q.includes('conflicts'))ask('Blog','Should the blog be included in this release or deferred?',6)
 const scope=facts.filter(f=>f.kind==='Required'||f.kind==='Constraint').map(f=>f.quote).join(' ')
 if(!tasks.length)missing('Deliverable','What should be delivered, and who will use it?',9)
 if(!facts.some(f=>f.id==='Timing'&&f.kind!=='Excluded'))missing('Deadline','What is the target delivery date?',6)
 else if(facts.some(f=>f.id==='Timing'&&f.kind==='Unclear'))ask('Timing','What exact delivery date should we plan for?',8)
 if(active('Website')&&!/\b(?:home|about|pricing|services)\b/i.test(source)&&!/landing page|(?:one|single|1)[ -]page/i.test(scope)&&!questions.has('Pages'))missing('Page names',has('Pages')?'Which pages should fill the requested page count?':'Which pages should the website include?',6)
 const confirmedClause=re=>decisionClauses.some(c=>c.eligible&&re.test(c.quote))
 if(active('Contact form')){
  const fields=active('Contact fields')

  const negativeRoute=decisionClauses.some(c=>!c.eligible&&/\b(?:no|not|never|without|don't|don’t|exclude\w*)\b/i.test(c.quote)&&/\b(?:submissions|entries|responses|leads)\b/i.test(c.quote)&&/\b(?:send|route|forward|deliver)\b/i.test(c.quote))
  const hasRoute=confirmedClause(explicitFormRoute)&&!negativeRoute
  if(!hasRoute)missing('Form routing',fields?'Where should form submissions go?':'Which fields should the form collect, and where should submissions go?',5)
  else if(!fields)missing('Form fields','Which fields should the form collect?',5)
 }
 if(active('Payments')){const method=/\b(?:Stripe|PayPal|UPI)\b/i.test(scope), confirmation=/\b(?:payment|checkout)\s+confirm|confirmation goes|payment receipt/i.test(source);if(!method||!confirmation)missing('Payment flow',method?'How should payment confirmation be delivered?':confirmation?'Which payment method should customers use?':'How should payments be collected and confirmed?',6)}
 if(active('Booking')){
  const hasWindow=decisionClauses.some(c=>c.eligible&&/\b(?:book\w*|slots?|available|appointments?|hours)\b/i.test(c.quote)&&/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:to|[–-])\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(c.quote))
  const confirms=confirmedClause(/\b(?:receptionist|front[ -]desk|staff|admin|system|team|we)\s+(?:will\s+)?confirms?\b[^.!?]*\bbookings?\b/i)
  if(!hasWindow||!confirms)missing('Booking flow',hasWindow?'Who confirms a booking?':confirms?'Which time slots should be available?':'Which time slots are available, and who confirms a booking?',6)
 }
 if(active('Reminders')&&!gaps.includes('Reminder channel')&&!facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&/\b(?:via|by|over)\s+(?:e-?mail|SMS|text message|WhatsApp|push notification)/i.test(f.quote)))missing('Reminder channel','Which channel is allowed for reminders?',10)

 if(active('Dashboard')){
  const metric=decisionClauses.some(c=>c.eligible&&/\b(?:dashboard|show|display|track|report|metrics?)\b/i.test(c.quote)&&/\b(?:revenue|sales|profit|conversion|traffic|orders|expenses|inventory)\b/i.test(c.quote))
  const data=decisionClauses.some(c=>c.eligible&&/\b(?:dashboard|data source|data from|source data|metrics?)\b/i.test(c.quote)&&/\b(?:from|using|import|is|use)\b[^.!?]*\b(?:CSV|Excel|database|API|spreadsheet|files?)\b/i.test(c.quote))
  if(!metric||!data)missing('Dashboard data',metric?'Which data sources should the dashboard use?':data?'Which metrics should the dashboard display?':'Which metrics and data sources should the dashboard use?',6)
 }
 if(active('Login'))missing('Access','Who can sign in and what can each role access?',5)
 if(active('Blog'))missing('Publishing','Who should be able to publish blog posts?',4)
 if(!facts.some(f=>f.kind==='Owner'&&/copy|text|content/i.test(f.quote)))missing('Content owner','Who supplies the remaining content and assets?',4)
 if(!/acceptance criteria|done when|approved when|complete when/i.test(source))missing('Acceptance','What must pass before you approve delivery?',5)
 return {facts,gaps,tasks,questions:[...new Map([...questions.values()].map(x=>[x.q,x])).values()].sort((a,b)=>b.w-a.w)}
}
if(typeof module!=='undefined')module.exports=review
