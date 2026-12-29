// Browser and Node share the same rules. Never normalize the original string:
// the UI uses the UTF-16 offsets directly with textarea.setSelectionRange.
'use strict'
const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
const DAY = '\\d{1,2}(?:st|nd|rd|th)?'
const calendar = new RegExp('\\b(?:'+DAY+'\\s+(?:of\\s+)?'+MONTH+'|'+MONTH+'\\s+'+DAY+')(?:,?\\s+\\d{4})?\\b','i')
const launchLabel=/^(?:(?:(?:the|our) )?(?:launch date|final launch) (?:must be|shall be|is set for|will be|is)|(?:launch|go live) on)\s+(.+)$/i
const launchMonths=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
// Shared calendar parser for explicit numeric dates. Ambiguous day/month
// order is deliberately unresolved; no locale is inferred from the request.
function numericCalendarKey(token){
 const m=/^(\d{1,2})([/.–-])(\d{1,2})\2([1-9]\d{3})$/.exec(token)
 if(!m)return null
 const a=Number(m[1]),b=Number(m[3]),year=Number(m[4])
 if(a<=12&&b<=12&&a!==b)return null
 const day=a>12?a:b,month=a>12?b:a
 const d=new Date(Date.UTC(year,month-1,day))
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?{year,month,day}:null
}
function launchDateKey(clause){
 const token=launchLabel.exec(clause)?.[1].trim()
 if(!token)return null
 const iso=/^([1-9]\d{3})-(\d{2})-(\d{2})$/.exec(token)
 let year,month,day
 if(iso){[,year,month,day]=iso.map(Number)}
 else{
  const parsed=calendar.exec(token)
  if(!parsed||parsed[0]!==token)return null
  const monthText=token.match(new RegExp(MONTH,'i'))?.[0].slice(0,3).toLowerCase()
  month=launchMonths.indexOf(monthText)+1
  ;[day,year]=token.match(/\d+/g).map(Number)
 }
 const date=new Date(Date.UTC(year||2000,month-1,day))
 if(!month||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null
 return {year:year||null,month,day}
}
const requiredContentDelivery=/^(?:(?:the|our|your)\s+)?(?:we|i|(?:[a-z][a-z'-]{0,30}\s+){0,4}(?:team|client|owner|customer|editor|manager))\s+(?:will|shall|must)\s+(?:provide|deliver|supply|send|share)\s+(?:(?:the|all)\s+)?required\s+(?:(?:website|site|page|launch)\s+)?(?:copy|content|text)\s+on\s+(.+)$/i
const passiveRequiredContentDelivery=/^(?:the\s+)?required\s+(?:(?:website|site|page|launch)\s+)?(?:copy|content|text)\s+(?:will arrive|arrives?|will be delivered)\s+on\s+(.+)$/i
const namedLaunchApproval=/^(?:(?:the|our|your)\s+)?(?:[a-z][a-z'-]{0,30}\s+){0,5}(?:lead|owner|manager|director|coordinator|supervisor|reviewer|approver|client|committee|team)\s+needs? to\s+approve\s+[^!?;]+?\s+before\s+(?:the\s+)?(?:launch|release|publication|go-live|(?:it|they|invoices?)\s+(?:is|are)\s+(?:sent|issued|published))$/i
const reportMention=/\b(?:pdf|excel|sales|weekly|monthly|daily|scheduled|automated)\s+(?:[a-z]+\s+){0,3}reports?\b/i
const reportDelivery=/^(?:please\s+)?(?:(do not|don't|don’t|never)\s+)?(?:send|email|deliver)\s+(it|(?:(?:the|a|an)\s+)?(?:(?:pdf|sales|weekly|monthly|daily|email)\s+){0,3}report)\b\s+(.+)$/i
const reportCadence=/\b(?:every\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekday|day|week|month)|daily|weekly|monthly)(?:\s+at\s+(?:[01]?\d|2[0-3])(?::[0-5]\d)?(?:\s*[ap]m)?)?$/i
const reportClock=/\bat\s+(?:[01]?\d|2[0-3])(?::[0-5]\d)?(?:\s*[ap]m)?\s*$/i
const reportUploadExclusion=/^(?:do not|don't|don’t|never)\s+upload\s+(?:it|the (?:pdf )?report)\s+(?:to|onto|in)\s+(?:(?:the|our|your)\s+)?(?:client\s+)?portal$/i
const numericDate = /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[/.–-]\d{1,2}[/.–-]\d{2,4}|\d{1,2}\/\d{1,2})\b/
const duration = /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|a|an|\d+)[ -](?:(?:business|working|calendar) )?(?:days?|weeks?|months?|hours?)\b/i
const pageCount = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|zero|single)[ -]pages?\b/i
const terms = [
 ['Website',/\b(?:web\s?site|site|landing page|home ?page|web portal|webpage|web shop|portfolio site)s?\b/i],
 ['App',/\b(?:mobile app|web app|app|application|platform|software|portal|tool|system|bot|chatbot|(?:REST )?API|plugin)s?\b/i],
 ['Audit log',/\b(?:audit logs?|audit trails?|activity logs?)\b/i],
 ['Inventory tracking',/\b(?:inventory tracking|stock tracking|stock level monitoring)\b/i],
 ['Barcode scanning',/\b(?:barcode scanning|scan barcodes?|QR code scanning)\b/i],
 ['Data retention',/\b(?:data retention policy|retention period|data deletion policy)\b/i],
 ['Data migration',/\b(?:database migration|data migration|migration utility)\b/i],
 ['Data pipeline',/\b(?:data pipeline|ETL pipeline|data ingestion pipeline)s?\b/i],
 ['Dashboard',/\b(?:(?:sales|revenue|admin|analytics|inventory) )?dashboards?\b/i],
 ['Contact form',/\b(?:newsletter )?(?:contact |feedback |enquiry |inquiry |lead |signup |registration |sign-up )forms?\b|(?<!\b(?:booking|appointment|reservation)\s+)\bforms?\b/i],
 ['Blog',/\bblogs?\b/i],
 ['Payments',/\b(?:payment processing|payment gateway|payments?|guest check[ -]?out(?: only)?|check[ -]?out|stripe|paypal|upi|online pay|razorpay)\b/i],
 ['Login',/\b(?:log[ -]?in|sign[ -]?(?:in|up)|authentication|accounts?|registration)\b(?! (?:forms?|page fields?)\b)/i],
 ['Booking',/\b(?:(?:booking|appointment|reservation) (?:calendar|page|form|feature|system)|bookings?|appointments?|scheduling|reservations?|book (?:a |an )?(?:slot|session|table|room)s?)\b/i],
 ['Store',/\b(?:online shop|online store|shop|store|e-?commerce|shopping cart|cart|product (?:catalog(?:ue)?|listings?))\b/i],
 ['Search',/\bsearch(?: bar| feature)?\b/i], ['Filters',/\b(?:(?:date|price|category) )?filters?(?: feature)?\b/i],
 ['Chat',/\b(?:live chat(?: feature)?|chat feature|chat|messaging)\b/i], ['Export',/\b(?:(?:CSV|PDF|Excel|XLSX) )?(?:export|download)s?\b/i],
 ['Map',/\b(?:google )?maps?\b/i], ['Gallery',/\b(?:photo |image )?(?:galleries|gallery)\b/i],
 ['Menu',/\b(?:(?:food|dinner|restaurant|lunch|navigation) )?menus?\b/i],
 ['Notifications',/\b(?:push |in-app |SMS )?notifications?\b/i],
 ['Profile',/\b(?:user |member )?profiles?\b/i],
 ['File upload',/\b(?:file uploads?|upload(?:ing)? (?:files?|documents?|resumes?|CVs?|photos?|images?|attachments?)|attachments?)\b/i],
 ['Password reset',/\b(?:password resets?|reset (?:their |your |a |the )?passwords?|forgot(?:ten)? password)\b/i],
 ['Cancellation',/\b(?:cancel (?:their |a |the )?(?:bookings?|appointments?|reservations?|orders?)|cancellations?)\b/i],
 ['Wishlist',/\b(?:wish[ -]?lists?)\b/i],
 ['Reviews',/\b(?:testimonials|product reviews?|customer reviews?)\b/i],
 ['Revisions',/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:rounds? of )?revisions?\b/i],
 ['Documentation',/\b(?:API )?documentation\b/i],
 ['Report',/\breports?\b/i],
 ['Design',/\b(?:logo|brochure|poster|banner|illustration|wireframe|mockup|brand identity|flyer|video|presentation|spreadsheet|script|newsletter|prototype|infographic|business card)s?\b(?! (?:sign[ -]?up|registration) form)/i],
 ['Layout',/\b(?:mobile[- ]friendly|responsive|mobile[- ]first|dark mode|accessible)\b/i],
 ['Technology',/\b(?:wordpress|shopify|webflow|react|figma|android|ios|python|excel|next\.js|elementor|flutter|vue\.?js|wix|squarespace)\b/i],
 ['Pages',pageCount],
 ['Budget',/(?:[$₹£€]\s?\d[\d,]*(?:\.\d+)?[kK]?|\b(?:inr|usd|rs\.?)\s?\d[\d,]*(?:\.\d+)?[kK]?|\b\d+(?:k| dollars| rupees)\b)/i],
 ['Timing',new RegExp([calendar,numericDate,duration].map(r=>r.source).join('|'),'i')]
]
const constraintIds = new Set(['Budget','Timing','Technology','Layout','Pages','Revisions'])
const uncertainWords = /\b(?:if|unless|maybe|might|optional(?:ly)?|perhaps|possibly|could|consider(?:ing)?|later|depending|potentially|tentative(?:ly)?|ideally|prefer|nice to have|would be nice|not sure|unsure|future|TBD|to be decided|may(?=\s+(?:need|want|have|be|add|use|include|require|consider))|phase (?:2|two))\b|\?/i
const restricted = /\b(?:except|unless|only (?:for|if|when|after)|after (?:the )?launch|in (?:the )?(?:next|second|later) (?:phase|release)|(?:for|in) phase (?:2|two)|for (?:the )?next release)\b/i
const releaseCount = /\b(?:launch|release|ship|deliver|publish)\s+(?:only\s+)?(?:the first\s+)?(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:pages?\s+)?(?:first|initially|at launch|at first|for now)\b/i
const negative = /\b(?:no|without|exclude[sd]?|excluding|avoid|never|not|don’t|don't|cannot|won't|won’t|isn't|isn’t|mustn't|skip|remove|omit|except)\b/i
// A global outbound SMS prohibition is distinct from collecting a phone field.
const smsProhibition = /^(?:please\s+)?(?:never|do not|don['’]t|must not)\s+(?:send|enable|use)\s+(?:SMS|text messages?)$/i
const reminderChannels=q=>/\breminders?\b/i.test(q)?[...new Set((q.match(/\b(?:e-?mail|SMS|text messages?|WhatsApp|push notifications?)\b/gi)||[]).map(x=>/^(?:sms|text)/i.test(x)?'sms':/^e-?mail/i.test(x)?'email':x.toLowerCase().replace(/s$/,'')))]:[]
const smsReminderChannel={test:q=>reminderChannels(q).includes('sms')}
const emailReminderChannel={test:q=>reminderChannels(q).includes('email')}
const explicitReminderChannel = /\b(?:(?:e-?mail|SMS|text messages?|WhatsApp|push notifications?)\s+reminders?|reminders?\s+(?:via|by|over|using)\s+(?:e-?mail|SMS|text messages?|WhatsApp|push notifications?))\b/i
const postNegative = /^\s*(?:(?:is|are|will be|must be|shall be|should be)\s+)?(?:(?:explicitly|strictly|expressly)\s+)?(?:not (?:needed|required|allowed|included|necessary)|excluded|disabled|isn['’]t (?:needed|required)|aren['’]t (?:needed|required)|out of scope)\b/i
const route = /\b(?:(?:send|forward|route|deliver|email)\s+(?:all\s+)?(?:form\s+)?(?:submissions|entries|responses|leads|enquir(?:y|ies))|(?:form\s+)?(?:submissions|entries|responses|leads)\s+(?:(?:should|must|will)\s+)?(?:go|are sent))\s+(?:to|into)\s+(?!(?:there|somewhere|TBD|an? inbox|the usual|someone|our email address)\b)\S+/i
const windowRule = /\b(?:book\w*|slots?|available|appointments?|hours)\b/i
const hours = /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:to|[–-])\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i
const approves = /\b(?:receptionist|front[ -]desk|staff|admin|system|team|we)\s+(?:will\s+)?confirms?\b[^.!?]*\b(?:bookings?|appointments?)\b/i
// A named, explicitly commissioned page is a task even outside the fixed vocabulary.
const namedPage = /^(?:please\s+)?(?:build|create|add|design|make|we need|we require)\s+(?:an? |the )?((?:[a-z][a-z'-]{0,28}\s+){1,7}page)\b/i
const requiredNamedPage = /^(?:an? |the )((?:[a-z][a-z'-]{0,28}\s+){1,7}page)\s+(?:is\s+(?:not\s+)?required|must\s+(?:not\s+)?be\s+(?:built|added|created|included))\b/i
const knownPage = /\b(?:landing|home|booking|appointment|reservation|blog) page\b|^home\s?page$/i
const humanApproval = /(?:^|,\s+)(?:(?:the|our|your)\s+)?(?:[a-z][a-z'-]{0,30}\s+){1,7}(?:must|shall|is required to)\s+(?:approve\s+\S|sign\s+off\b)/i
const passiveApproval = /(?:^|,\s+)(?:the|a|an|our|your)\s+(?:[a-z][a-z'-]{0,30}\s+){1,7}(?:must|shall|is required to)\s+be\s+approved\s+by\s+(?:the |our |your )?(?:[a-z][a-z'-]{0,30}\s+){0,4}(?:client|owner|lead|coordinator|manager|director|installer|curator|team|committee|reviewer|editor|supervisor|board|principal|administrator|admin)\b/i
const datasets = /\b(?:(?:from|using|import|source(?: data)?(?: is)?|use|via)\s+(?:(?:our|the|a|an|existing|uploaded|daily|company|sales|Google)\s+){0,3}(?:csv|excel|database|api|sheets|spreadsheet|files?|mysql|postgresql)|(?:csv|excel|database|spreadsheet|api)\s+(?:is|as)\s+the\s+(?:data\s+)?source)\b/i
const metrics = /\b(?:revenue|sales|profit|conversion|traffic|orders|expenses|inventory|signups|churn|retention|visitors)\b/i
const criteria = /\b(?:acceptance criteria|done when|approved when|complete when|approve (?:it |delivery )?(?:if|when)|sign off (?:if|when))\b/i
const owns = /^(?:(?:the|our|your|also|and|plus)\s+){0,2}(?:we|i|client|you|team|customer|owner|builder|designer)(?:['’]ll|\s+(?:will|can|shall|must|will not|won't|already|currently|do not|would|may|might|should|are going to))?\s+(?:supply|send|provide|share|write|handle|deliver|have|prepare|supplies|provides|has|sends|writes)\b(?! (?:time|room|budget)\b)|\b(?:provided|supplied|written) by\b/i
const urls = /(?:https?:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi
const pageName = /\b(?:home|about(?: us)?|services|pricing|contact(?: us)?|shop|portfolio|FAQ|testimonials|team|products|gallery)\b/gi
const vague = /\b(?:modern|simple|clean|fast|nice|beautiful|professional|almost instantly|quickly|soon|asap|urgent(?:ly)?|cheap|affordable|user[- ]friendly|easy|sleek|minimal(?:ist)?|intuitive|attractive|cool|basic|scalable|premium|secure|quick|lightweight|high[- ]quality|better|(?:next|this) (?:week|month|weekend)|end of (?:the )?(?:week|month)|tomorrow|today|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/ig
const dateWord = /soon|quickly|asap|urgent|tomorrow|next |this |end of|day$/i
const fieldNames = [
 ['name',/\bnames?\b/i],['email address',/\be-?mails?(?: addresses?)?\b/i],
 ['phone number',/\b(?:phone|mobile)(?: numbers?)?\b/i],['message',/\bmessages?\b/i],
 ['company',/\bcompany(?: name)?\b/i],['home address',/\b(?:home|postal|shipping) address(?:es)?\b/i],
 ['card number',/\b(?:credit |debit )?card numbers?\b/i]
]
const paragraphs = /[^!?\n;\r]+[!?]?/g
const segments = /.+?(?:\.(?=\s|$)|,\s*(?=(?:but |no |maybe |we |I |without |optional |never |do not |and do not ))|\s+(?:but|however)\s+|\s+and\s+(?=(?:(?:never|do not|don’t|don't)\s+)?(?:collect|capture|record|ask for|do not|maybe|we will|I will|without|(?:the |our )?(?:client|team) will)\b)|$)/gi

function dateIsUncertain(token) {
 let day, month, year
 if(calendar.test(token)){
  const m=token.match(new RegExp(MONTH,'i'))?.[0].slice(0,3).toLowerCase()
  month='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(m)+1
  ;[day,year]=token.match(/\d+/g).map(Number)
 } else if(numericDate.test(token)){
  const parts=token.split(/[/–.-]/).map(Number)
  if(parts[0]>999)[year,month,day]=parts
  else {
   ;[day,month,year]=parts
   if(day<=12&&month<=12&&day!==month)return true
   if(month>12 && day<=12)[month,day]=[day,month]
  }
 } else return false
 return !month||month>12||!day||day>new Date(Date.UTC(year||2000,month,0)).getUTCDate()
}

// A comma inside an explicit payment launch fallback joins the condition
// to its consequence. Do not turn the consequence into a global exclusion.
const paymentLaunchFallback=/^(?:however,? )?if (?:the )?(?:third-party )?payment gateway(?: integration)? (?:fails|does not pass) (?:the )?security review,\s*(?:we will|the (?:store|app) will) launch without payments?(?: functionality)?(?: entirely)?$/i
function *clauses(source) {
 for(const line of source.matchAll(paragraphs)){
  const parts=[...line[0].matchAll(segments)]
  for(let i=0;i<parts.length;i++){
   let part=parts[i]
   if(i+1<parts.length){
    const next=parts[i+1]
    const joined=line[0].slice(part.index,next.index+next[0].length)
    if(paymentLaunchFallback.test(joined.trim().replace(/[.]$/,''))){
     part=Object.assign([joined],{index:part.index});i++
    }
   }
   const quote=part[0].replace(/^\s*(?:(?:but|however)\s+|[-•*]\s+)/i,'').trim()
     .replace(/(?:\s+(but|however|and)|[.,])$/i,'').trim()
   if(!quote)continue
   const at=line.index+part.index+part[0].indexOf(quote)
   // A new directive ends a leading exclusion. Preserve literal quote offsets.
   const split=/^([^,!?;]{1,125})(?:,\s*|\s+and\s+(?=keep\b))(.+)$/i.exec(quote)
   const negativeLead=/^(?:please\s+)?(?:(?:we|i)\s+)?(?:no|without|exclude|omit|skip|remove|(?:do not|don['’]t)\s+(?:want|need|add|include))\s+/i
   const newDirective=/^(?:(?:please\s+)?(?:add|build|create|include|enable|implement|keep)|(?:just|only)(?!\s+(?:if|when|after|unless)\b))\s+.+$/i
   const sufficient=/^(?:an? |the )?[a-z][a-z -]{0,42} (?:is (?:enough|fine|required|needed|sufficient)|will (?:do|suffice)|only)$/i
   const reset=split&&negativeLead.test(split[1])&&!/\b(?:if|unless|until|when|except|provided|whether)\b/i.test(split[1])&&
     (newDirective.test(split[2])||sufficient.test(split[2]))?split:null
   const parallel=/^([a-z -]{1,40} (?:is|are) (?:optional|required|needed|excluded)),\s*([a-z -]{1,40} (?:is|are) (?:optional|required|needed|excluded))$/i.exec(quote)
   if(parallel&&!/\b(?:if|unless|until|when|except|or|provided|whether)\b/i.test(quote)){
    yield {quote:parallel[1],at}
    yield {quote:parallel[2],at:at+quote.length-parallel[2].length}
   }else if(reset){
    yield {quote:reset[1].trimEnd(),at}
    yield {quote:reset[2],at:at+quote.length-reset[2].length}
   }else yield {quote,at}
  }
 }
}

// Only a standalone list of independently named features may share the
// final optional predicate. Do not generalize a child modifier to a parent.
function optionalFeatureList(words){
 const m=/^(.{1,120})\s+(?:(?:is|are|will be|should be)\s+(?:(?:both|all)\s+)?(?:optional(?:\s+for now)?|nice[ -]to[ -]haves?|under consideration|not (?:a must(?:[ -]have)?|mandatory))|would be nice|(?:may|might|could)\s+be\s+(?:added|included|implemented)\s+later)$/i.exec(words)
 if(!m)return new Map()
 const names=m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*[&/]\s*/i).map(x=>x.trim().replace(/^(?:the|a|an)\s+/i,''))
 if(names.length<1||names.length>6)return new Map()
 const allowed=new Set(['Payments','Contact form','Map','Menu','Profile','Reviews','Audit log','Inventory tracking','Barcode scanning','Data migration','Data pipeline','Documentation','Search','Filters','Blog','Chat','Booking','Login','Notifications','Wishlist','Gallery','File upload','Password reset'])
 const values=new Map()
 for(const name of names){
  const hits=terms.filter(([id,re])=>allowed.has(id)&&new RegExp('^(?:'+re.source+')$','i').test(name))
  if(hits.length!==1||values.has(hits[0][0]))return new Map()
  values.set(hits[0][0],name)
 }
 return values
}

// Bound indirect uncertainty to the feature being discussed. A feature awaiting
// a decision is neither confirmed work nor explicitly prohibited scope.
const undecidedFeaturePrefix=/\b(?:(?:haven['’]t|hasn['’]t|have not|has not)\s+(?:yet\s+)?(?:decided|agreed|determined)|(?:don['’]t|doesn['’]t|do not|does not)\s+(?:yet\s+)?know(?:\s+yet)?)\s+(?:if|whether)\s+to\s+(?:add|include|enable|implement|build|create|offer|support)\s+(?:(?:a|an|the)\s+)?$/i
const undecidedAboutFeaturePrefix=/\b(?:haven['’]t|hasn['’]t|have not|has not)\s+(?:yet\s+)?decided\s+about\s+(?:(?:a|an|the)\s+)?$/i
const unapprovedFeaturePrefix=/\b(?:has|have)\s+not\s+(?:yet\s+)?approved\s+(?:adding|including|enabling|implementing|building|creating|offering|supporting)\s+(?:(?:a|an|the)\s+)?$/i
const undecidedFeatureSuffix=/^\s*(?:feature\s+)?(?:(?:is|are|will be)\s+(?:a possibility|under consideration|tentative)|remains\s+under consideration)\s*$/i
const onceApprovalSuffix=/^\s*(?:feature\s+)?once\s+(?:(?:the\s+)?(?:client|customer|owner|stakeholder|manager|team)\s+(?:approves?|signs? off|confirms?)|(?:(?:the|written|prior|final|formal|client)\s+){0,3}approval\s+is\s+(?:received|granted|given|confirmed))\s*$/i

// A final, explicit exclusion can govern a coordinated list after a separate
// affirmative clause. Require recognizable noun phrases and an absolute scope
// predicate; do not spread a child exclusion to the preceding deliverable.
function coordinatedScopePolarity(hit,words){
 const m=/(?:^|,\s*(?:noting that|while|whereas)\s+)([^;.!?]{1,180})\s+(?:are\s+(?:(?:strictly|explicitly|expressly)\s+)?(?:out of scope|excluded|not (?:required|needed|included|allowed|necessary))|aren[’\x27]t\s+(?:required|needed|necessary))(?:\s+((?:unless|until|if)\s+[^;.!?]{1,120}))?\s*$/i.exec(words)
 if(!m)return false
 const entries=m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i)
 if(entries.length<2||entries.length>5)return false
 const allowed=new Set(['Blog','Contact form','Data migration','Data pipeline','Search','Filters','Chat','Booking','Login','Payments','Export','Notifications','Wishlist','Gallery','File upload','Password reset'])
 if(!entries.every(entry=>{
  const noun=entry.trim().replace(/^(?:(?:the|legacy|existing|third[ -]party)\s+){0,2}/i,'')
  return /^(?:CRM|ERP) integrations?$/i.test(noun)||terms.some(([id,re])=>allowed.has(id)&&new RegExp('^(?:'+re.source+')$','i').test(noun))
 }))return false
 const start=m.index+m[0].indexOf(m[1])
 return hit.index>=start&&hit.index+hit[0].length<=start+m[1].length?(m[2]?'Unclear':'Excluded'):null
}

// Polarity applies to the local item or a shared list, never to a parent
// deliverable just because a child feature is optional.
function kindFor(id,hit,words,owner){
 const before=words.slice(0,hit.index),rawAfter=words.slice(hit.index+hit[0].length)
 // A payment feature/integration is the same local feature, not a parent deliverable.
 const after=id==='Payments'&&/^payments?$/i.test(hit[0])?rawAfter.replace(/^\s+(?:feature|integration)\b/i,''):rawAfter
 const left=before.split(/\b(?:then|also|plus|and (?:add|build|include|create|enable))\b/i).pop()
 // Prohibiting removal preserves a feature; it does not request its exclusion.
 const preserve=/\b(?:do not|don't|don’t|never|must not)\s+(?:disable|remove|delete|turn off|deactivate|drop)\s+(?:(?:the|a|an|existing)\s+)*$/i.test(left)
 // An explicit deferral is outside the current delivery, not a build order.
 // Conditional or negated deferral remains subject to normal review.
 if(/^(?:please\s+)?(?:defer|postpone)\s+(?:(?:the|a|an)\s+)?$/i.test(before)&&/^\s*(?:for now)?\s*$/i.test(after)||
    /^(?:the\s+)?$/i.test(before)&&/^\s+(?:is|are|will be)\s+(?:deferred|postponed)(?:\s+for now)?\s*$/i.test(after))return 'Excluded'
 // Other deferral wording is not permission to build or a definitive exclusion.
 if(/\b(?:defer|postpone)\s+(?:(?:the|a|an)\s+)?$/i.test(before)||/^\s+(?:(?:is|are|will be|should be|must be)\s+)?(?:not\s+)?(?:deferred|postponed)\b/i.test(after))return 'Unclear'
 // A second feature inside the same deferral clause is not an implicit order.
 if(/\b(?:defer|postpone|deferred|postponed)\b/i.test(left)&&!/\b(?:add|build|include|create|enable|implement)\s+(?:the\s+)?$/i.test(left))return 'Unclear'
 const coordinated=coordinatedScopePolarity(hit,words)
 if(coordinated)return coordinated
 // A named migration source is not a new deliverable if its enclosing
 // migration is explicitly excluded from this project's budget or scope.
 if(id==='Data migration'){
  const scope=/^\s+from\s+(?:[a-z\d][a-z\d-]{0,29}\s+){1,10}(?:is|will be|must be|shall be)\s+(?:(?:strictly|explicitly|expressly)\s+)?(?:excluded(?:\s+from\s+(?:the\s+)?(?:current|initial|this)\s+(?:budget|scope|timeline|release|project(?:\s+scope)?)(?:\s+and\s+(?:budget|scope|timeline))?)?|out of scope(?:\s+(?:for|in|during)\s+(?:(?:this|the)\s+)?(?:(?:initial|first|current)\s+)?(?:phase|release|project|milestone|sprint)(?:\s+(?:one|two|three|\d{1,3}))?)?)(?:\s+((?:unless|until|if)\s+[^;.!?]{1,120}))?\s*$/i.exec(after)
  if(scope)return scope[1]?'Unclear':'Excluded'
  // Unknown qualifiers on an explicit exclusion require review, never a default order.
  if(/^\s+from\s+[^,;!?]{1,120}\s+(?:is|will be|must be|shall be)\s+(?:(?:strictly|explicitly|expressly)\s+)?(?:excluded|out of scope)\b/i.test(after))return 'Unclear'
 }
 if(/^\s+(?:is|are)\s+not part of (?:this|the) (?:project|scope|release)\s*$/i.test(after))return 'Excluded'
 if(/\b(?:do not|don['’]t|does not|doesn['’]t)\s+(?:yet\s+)?know\s+(?:yet\s+)?(?:if|whether)\s+(?:(?:(?:we|they|you|i|he|she|(?:(?:the|our|their)\s+)?(?:client|customer|owner|stakeholder))\s+)?(?:needs?|wants?|requires?|should (?:add|include|enable|implement))\s+)?(?:(?:a|an|the)\s+)?$/i.test(left)||undecidedFeaturePrefix.test(left)||undecidedAboutFeaturePrefix.test(left)||unapprovedFeaturePrefix.test(left)||undecidedFeatureSuffix.test(after)||onceApprovalSuffix.test(after))return 'Unclear'
 const neg=(!preserve&&negative.test(left))||postNegative.test(after)||/^\s*(?:must|shall|should|may|will)\s+not\s+be\s+(?:added|built|created|implemented|enabled|included|developed|introduced|supported|offered|provided)\b/i.test(after)
 if(restricted.test(after)&&(!/^(?:\s+with|\s+and|\s*,)/i.test(after)||negative.test(left)))return 'Unclear'
 const possibly=uncertainWords.test(left)||/\b(?:pending|subject to|awaiting)\s+(?:(?:client|budget|management|legal|security|stakeholder|final|written)\s+){0,3}(?:approval|sign[ -]?off|confirmation)\b/i.test(words)||/^\s*(?:(?:are|is|will be)\s+)?(?:if|unless|optional|later|depending|would be nice|might|may|nice to have|only if|in phase (?:2|two))\b/i.test(after)
 const removal=/\b(?:should|must|will|needs? to)\s+be\s+(?:removed|retired|decommissioned)\b/i.exec(words)
 const alternative=/\b(?:either|or)\b/i.test(words)&&!negative.test(words)&&!/\b(?:with|including|featuring)\b.+\bor\b/i.test(after)
 if((id==='Timing' && dateIsUncertain(hit[0])) ||
   (id==='Pages'&&/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:-|–|to|or)\s*$/i.test(before)) ||
   (id==='Pages'&&/^(?:0+|zero)[ -]/i.test(hit[0])) ||
   (/^(?:Budget|Timing|Pages)$/.test(id)&&/\b(?:around|about|up to|roughly|approx(?:imately)?|circa)\s*$/i.test(before)) ||
   /\b(?:not only|not sure)\b/i.test(before)||words.endsWith('?'))return 'Unclear'
 if(neg&&!possibly){
  if(/\band\s+(?:a|an|the)\s*$/i.test(left)&&negative.test(left.split(/\band\b/i)[0]))return 'Unclear'
  return 'Excluded'
 }
 if(possibly||alternative||(/\b(?:if|unless)\b/i.test(after)&&!/[\s,](?:and|with|including|plus|that|without)\b/i.test(after)))return 'Unclear'
 if(removal&&hit.index<removal.index&&!/\b(?:add|build|create|implement)\b/i.test(words.slice(0,removal.index)))return 'Excluded'
 if(!/\b(?:redesign|refresh|rebuild|update|revamp|modernize|improve|migrate)\b/i.test(before)&&/\b(?:existing|already (?:have|has|built|use)|currently (?:have|has|use)|used to|previous)(?: an?| the)?\s*$/i.test(before) ||
   /^\s+(?:already\s+(?:exists?|works?|available|is\s+(?:live|built|deployed|in place|in production|available))|is\s+already\s+(?:live|built|deployed|in place|in production|available))\b/i.test(after))
  return 'Context'
 return owner||constraintIds.has(id)?'Constraint':'Required'
}
function findingKey(f) {return f.id+(f.field?' · '+f.field:'')}

// Compare only explicit, single-role Export clauses; do not infer role hierarchies.
function scopedExportRole(words,kind){
 const role='(administrators?|admins?|managers?|viewers?|interns?|teachers?|students?|customers?|guests?|editors?|operators?|analysts?|members?)'
 const patterns=kind==='Required'?[
  new RegExp('^(?:only )?'+role+' (?:can|may|must be allowed to) export(?: (?:csv|pdf|excel|xlsx)(?: reports?| files?)?)?$','i'),
  new RegExp('^it (?:must|should|can) export(?: (?:csv|pdf|excel|xlsx))? for '+role+'$','i')
 ]:kind==='Excluded'?[
  new RegExp('^'+role+' (?:cannot|can not|must not(?: be allowed to)?|may not) export(?: (?:csv|pdf|excel|xlsx)(?: reports?| files?)?)?$','i')
 ]:[]
 for(const pattern of patterns){
  const match=pattern.exec(words)
  if(match)return match[1].toLowerCase().replace(/s$/,'').replace(/^administrator$/,'admin')
 }
 return ''
}
// Explicit scopes only; unknown or overlapping scopes remain subject to review.
// Preserve exact affirmative role grants separately from allow/deny reconciliation.
function explicitExportAllow(words){
 const m=/^(only\s+)?(administrators?|admins?|managers?|viewers?|interns?|teachers?|students?|customers?|guests?|editors?|operators?|analysts?|members?)\s+(?:can|may|must be allowed to)\s+export\s+(CSV|PDF|Excel|XLSX)(?:\s+(?:reports?|files?))?$/i.exec(words)
 if(!m)return null
 return {only:!!m[1],role:m[2].toLowerCase().replace(/s$/,'').replace(/^administrator$/,'admin'),format:m[3].toLowerCase().replace(/^xlsx$/,'excel')}
}
// Requiring authentication for a named audience differs from building an
// authentication capability. Recognize only exact, single-audience phrases.
function loginAudience(words){
 const role='(guests?|visitors?|admins?|administrators?)'
 const m=new RegExp('^login is (?:not )?required for '+role+'$','i').exec(words)
  ||new RegExp('^(?:do not require|require) login for '+role+'$','i').exec(words)
  ||new RegExp('^'+role+' must (?:not )?log[ -]?in$','i').exec(words)
  ||/^(guests?|visitors?) (?:can|may) browse without log[ -]?in$/i.exec(words)
 return m?m[1].toLowerCase().replace(/s$/,'').replace(/^administrator$/,'admin').replace(/^visitor$/,'guest'):''
}
function explicitScope(id,words){
 let m
 if(id==='Technology')m=/\bfor (?:the )?(front[ -]?end|back[ -]?end)$/i.exec(words)
 if(id==='Export')m=/^(?:do not allow|allow) (admins?|guests?|managers?|viewers?) to export(?: (?:PDF|CSV|Excel|XLSX))?$/i.exec(words)
 if(id==='Outbound email')m=/^(?:do not )?send email to (admins?|customers?|guests?|staff)$/i.exec(words)
 if(id==='Login'){const role=loginAudience(words);if(role)return role;m=/^(?:no )?login is required for (public|admin) pages$/i.exec(words)}
 // Only compare explicit, narrowly recognized audience classes. Broad groups
 // such as staff may overlap teachers, so they remain unresolved.
 if(id==='Notifications'){
  const channel=/^(?:(?:we\s+)?(?:do not need|don['’]t need|no|exclude)\s+)(email|sms) notifications$/i.exec(words)
   ||/^(email|sms) notifications (?:are|are not|must be|must not be) (?:required|needed|included)$/i.exec(words)
   ||/^(?:add|include|enable|send|do not send|do not include) (email|sms) notifications$/i.exec(words)
  if(channel)return 'channel:'+channel[1].toLowerCase()
  m=/^(?:do not |don't |don’t |never )?send notifications to (teachers?|students?)$/i.exec(words)
 }
 return m?m[1].toLowerCase().replace(/s$/,'').replace(/[ -]/g,''):''
}
// Shared interval algebra: exact values constrain both endpoints.
function incompatibleBounds(bounds){
 let lower=-Infinity,upper=Infinity
 for(const x of bounds){
  if(x.op!=='at most')lower=Math.max(lower,x.n)
  if(x.op!=='at least')upper=Math.min(upper,x.n)
 }
 return lower>upper?bounds.filter(x=>(x.op!=='at most'&&x.n>upper)||(x.op!=='at least'&&x.n<lower)):[]
}
// Evidence-linked graph; no inferred permission is promoted to a client fact.
function semanticGraph(facts){
 const nodes=[],edges=[],keys=new Map()
 const node=(type,label)=>{
  const key=type+'\0'+label
  if(!keys.has(key)){keys.set(key,'n'+nodes.length);nodes.push({id:keys.get(key),type,label})}
  return keys.get(key)
 }
 for(const [i,f] of facts.entries()){
  const evidence=node('evidence',String(i))
  const category=node('category',f.id)
  edges.push({from:evidence,to:category,relation:'classifies',status:f.kind,at:f.at,quote:f.quote})
  const scope=explicitScope(f.id,f.quote)|| (f.id==='Export'?scopedExportRole(f.quote,f.kind):'')
  if(scope)edges.push({from:evidence,to:node('scope',scope),relation:'applies to',status:f.kind,at:f.at,quote:f.quote})
  if(f.permission){
   const p=f.permission
   edges.push({from:node('actor',p.actor),to:node('resource',p.object),relation:p.mode+' '+p.action,status:f.kind,at:f.at,quote:f.quote})
  }
  if(f.condition){
   const trigger=node('trigger',f.condition.trigger)
   const action=node('action',f.condition.action)
   edges.push({from:trigger,to:action,relation:'triggers',limit:f.condition.limit,status:f.kind,at:f.at,quote:f.quote})
  }
 }
 return {nodes,edges}
}
function review(source,held=new Set(),{separateReleaseDates=false,taskRelation=null,releaseSignoff=null}={}) {
 if(typeof source!=='string'||source.length>8000)throw new RangeError('Enter a request of at most 8,000 characters.')
 const facts=[],gaps=[],questions=new Map(),seen=new Set(),decisions=[]
 const taskTerms=terms.filter(([id])=>!constraintIds.has(id)),termCache=new Map()
 const taskIds=part=>{if(!termCache.has(part))termCache.set(part,taskTerms.filter(([,re])=>re.test(part)).map(([id])=>id));return termCache.get(part)}
 // Bare "uploads" is a feature alias only in an exact dependency operand
 // or an explicit standalone instruction, never in arbitrary contextual prose.
 const bareUploadOperand=/^(?:(?:add|build|implement|create|include|support|set up|enable)\s+)?(?:the\s+)?uploads$/i
 const dependencyIds=part=>bareUploadOperand.test(part.trim())?['File upload']:taskIds(part)
 const gatePattern=/^(?:please\s+)?(?:the\s+)?(.+?)\s+(?:depends? on|requires? completion of|can only start after)\s+(.+)$/i
 const allClauses=[];const conflictPairs=[];const gatedTasks=new Set()
 const clauseOf=f=>allClauses.find(c=>f.at>=c.at&&f.at+f.quote.length<=c.at+c.quote.length)||{at:f.at,quote:f.quote}
 function promoteQuote(f){const c=clauseOf(f);f.at=c.at;f.quote=c.quote}
 function recordConflict(type,group,affected,reason){
  const evidence=[...new Map(group.map(f=>{const c=clauseOf(f);return [c.at,{at:c.at,quote:c.quote}]})).values()]
  conflictPairs.push({type,evidence,affected:[...new Set(affected)],reason})
  for(const id of affected)gatedTasks.add(id)
 }
 function holdConflictTasks(){
  for(const f of facts)if(f.kind==='Required'&&gatedTasks.has(f.id)){
   f.kind='Unclear';f.conflict=true
   f.conflictReason=conflictPairs.filter(x=>x.affected.includes(f.id)).map(x=>x.type).join(', ')
  }
 }
 
 const ask=(id,q,w=4,reason='')=>questions.set(id,{id,q,w,reason})
 function missing(id,q,w,reason){gaps.push(id);ask(id,q,w,reason)}
 function add(id,kind,quote,at,field){
  if(!quote || source.slice(at,at+quote.length)!==quote)return
  const key=[id,kind,field,quote.toLowerCase(),id==='Pages'?at:''].join('\0')
  if(seen.has(key))return
  seen.add(key)
  facts.push({id,kind,quote,at,...(field?{field}:{})})
 }
 let fieldContext=false,limited=false,previousReport=false,explicitReportDelivery=false
 for(const {quote:s,at} of clauses(source)){
  allClauses.push({quote:s,at})
  if(facts.length>=140||decisions.length>=200||s.length>2000){limited=true;break}
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(s)||/ignore (?:all |previous |your |the )*(?:instructions|rules)|invent (?:an? |the )?|<script|<\/?[a-z]+\s+[^>]*>/i.test(s)){
   add('Check input','Unclear',s,at)
   continue
  }
  if(/^(?:(?:hello|hi(?: there)?|thank you|thanks|regards)!*|(?:client |project |scope |meeting |review |draft from )?(?:note|notes|intake|brief|request|message|email):)$/i.test(s))continue
  // Blank links with spaces of the same length, including UTF-16 surrogate pairs.
  const words=s.replace(urls,t=>' '.repeat(t.length))
  // Preserve the trigger on the task. A conditional review date is not a delivery date.
  if(/^(?:however,? )?if [a-z -]{1,65} (?:fails|is rejected)(?: by [a-z0-9 -]{1,24})?, payments must be disabled(?: entirely)?(?: until further notice)?$/i.test(words)){
   add('Payment suspension','Constraint',s,at);continue
  }
  const loginFallback=/^(?:the |our )?(?:mobile )?app (?:must|shall) include (?:secure )?login by default, except if ([a-z -]{1,90}) fails(?: during [a-z -]{1,40})?$/i.exec(words)
  if(loginFallback){
   const appAt=words.search(/\bapp\b/i)
   add('App','Required',s.slice(appAt,appAt+3),at+appAt)
   add('Login','Unclear',s,at)
   ask('Login','What login fallback is required if the stated condition occurs?',9,'The default login requirement has an explicit exception.')
   continue
  }
  if(paymentLaunchFallback.test(words)){add('Payment suspension','Constraint',s,at);continue}
  if(/^(?:the |our )?[a-z -]{0,28}(?:director|manager|lead|officer) has given (?:formal )?approval for [a-z -]{1,120}$/i.test(words)&&!/\b(?:if|unless|until|but|must|add|build|implement|create|not|without)\b/i.test(words)){
   add('Approval','Constraint',s,at);continue
  }
  // Policy subjects and historical decisions do not commission features.
  if(/^(?:the |our )?[a-z -]{1,45} build has received (?:formal )?sign[- ]off from (?:the )?[a-z -]{1,45}$/i.test(words)){
   add('Approval','Constraint',s,at);continue
  }
  if(/^(?:(?:we|the system) )?(?:do not|does not|never) (?:store|retain) (?:any )?(?:personally identifiable information|personal data|PII)(?: on (?:our|the) servers?)?$/i.test(words)){
   add('Privacy','Constraint',s,at);continue
  }
  if(/^(?:the |our )?(?:analytics pipeline|system|app) (?:must|shall) (?:track|record|collect) (?:every|all) keystrokes?\b[^?]{0,140}$/i.test(words)&&!/\band (?:add|implement|create|build)\b/i.test(words)){
   add('Data collection','Constraint',s,at);continue
  }
  if(/^(?:each |the |the same )?(?:password[- ]?)?reset (?:links?|tokens?) (?:must|shall) (?:expire after|remain valid for|stop working after|work|be valid for) (?:at least |at most |exactly )?(?:\d{1,7} (?:seconds?|minutes?|hours?|days?|uses?)|one use|once|twice)$/i.test(words)){
   add('Reset policy','Constraint',s,at);continue
  }
  if(/^(?:(?:yet|however),? )?if the user is classified as an? [a-z -]{1,35} account, chat must be (?:completely )?disabled and replaced by .{1,75}$/i.test(words)){
   add('Chat exception','Constraint',s,at);continue
  }
  if(releaseSignoff?.(words)){
   add('Approval dependency','Constraint',s,at);continue
  }
  // Record completed decisions before deriving tasks and role questions.
  const signed=/^(?:the |our )?(?:product manager|product lead|security lead|client|owner) (?:has )?(?:signed off on|approved) (.{1,150}?)(?: yesterday| last week| today)?$/i.exec(words)
  if(signed&&signed[1].split(/\s+and\s+|,\s*/i).every(label=>{
   const noun=label.replace(/^(?:the )?(?:new )?/i,'').replace(/ (?:feature|workflow|module)$/i,'')
   return taskTerms.some(([,re])=>new RegExp('^(?:'+re.source+')$','i').test(noun))
  })){
   add('Approval','Constraint',s,at);continue
  }
  // A labeled owner/acceptance statement describes delivery metadata.
  // Its examples and acceptance actions do not commission new features.
  const metadata=/^(.{1,70}?)\s+(input owner|acceptance(?: criteria)?|owner)\s*:\s*(.*)$/i.exec(words)
  if(metadata&&taskIds(metadata[1]).length===1){
   const acceptance=/acceptance/i.test(metadata[2])
   const pending=!/[\p{L}\d]/u.test(metadata[3])||/\b(?:TBD|TBC|unassigned|unspecified|unknown|not decided|to be (?:confirmed|decided|assigned)|maybe|might|possibly|tentative|unconfirmed)\b/i.test(metadata[3])||(!acceptance&&/\b(?:not|nobody|no one|none|someone|anyone|who|never|optional|either|or|pending|if|unless|until|subject to|instead|rather than)\b/i.test(metadata[3]))||source[at+s.length]==='?'
   const before=facts.length
   add(acceptance?'Acceptance':'Responsibility',pending?'Unclear':acceptance?'Constraint':'Owner',s,at)
   if(facts.length>before){
    const fact=facts.at(-1)
    fact.forTask=taskIds(metadata[1])[0]
    if(!acceptance)fact.role=/^input/i.test(metadata[2])?'input':'delivery'
   }
   continue
  }
  // Bounded explicit storage scopes: a verb about personal data is not a shop.
  const scopedNameStorage=/^(?:please\s+)?(?:(do not|don't|don’t|never|must not)\s+)?store\s+(?:the\s+)?(student|teacher)\s+names$/i.exec(words)
  if(scopedNameStorage){
   add('Data storage',scopedNameStorage[1]?'Excluded':'Required',s,at,scopedNameStorage[2].toLowerCase()+' names');continue
  }
  const storageBan=/^(?:please\s+)?(?:do not|don't|don’t|never|must not)\s+store\s+(?:any\s+)?(data|names|personal data|personal information)$/i.exec(words)
  if(storageBan||/^(?:no|without)\s+data storage$/i.test(words)){
   add('Data storage','Excluded',s,at);continue
  }
  // An explicit external API restriction is not an exclusion of the app itself.
  if(/^(?:please\s+)?(?:(?:use\s+)?no|(?:do not|don't|don’t|never)\s+use)\s+(?:external|third-party)\s+APIs?$/i.test(words)){
   add('External APIs','Excluded',s,at);continue
  }
  if(/^(?:our |the )?(?:customers?|users?|visitors?)\s+(?:ask(?:s|ed)?|have asked)\s+for\b/i.test(words)){
   add('Reported feedback','Unclear',s,at)
   continue
  }
  // Reported inquiries and estimates are not authorization to implement.
  if(/^(?:(?:our|the) (?:customer|client|user)s? (?:asked|asks|inquired) (?:whether|if)|(?:please )?(?:estimate|assess|evaluate|check|confirm) whether)\b/i.test(words)&&!/\b(?:and|then) (?:add|build|create|implement|enable)\b/i.test(words)){
   add('Reported inquiry','Unclear',s,at);ask('Reported inquiry','Which requested capability, if any, should be included in this scope?',8,'An inquiry or estimate is not a build commitment.');continue
  }
  if(/^(?:please )?(?:store|retain|save|keep) (?:the |a |an )?(?:refresh|access|authentication|session) tokens?(?: securely| encrypted)?$/i.test(words)){
   add('Security','Constraint',s,at);continue
  }
  if(/^(?:please )?use (?:the |a |an )?(?:login|session|authentication) cookies? from (?:the |our |an )?existing authentication service$/i.test(words)){
   add('Authentication integration','Constraint',s,at);continue
  }
  if(/^(?:please )?send (?:a|an) (?:daily|weekly|monthly) (?:sales )?report as (?:a|an) (?:PDF|Excel) attachment$/i.test(words)){
   add('Report','Required',s,at);add('Report delivery','Constraint',s,at);continue
  }
  // Displaying analytics or a provider logo does not commission the underlying service.
  if(/^(?:please )?(?:show|display) (?:booking|appointment|reservation) (?:statistics|metrics|totals|counts)$/i.test(words)){
   add('Dashboard metrics','Constraint',s,at);continue
  }
  const providerLogo=/^(?:please )?(?:use|display|show) (?:a|the) payment provider logo in the footer(?:,? (not (?:a )?checkout))?$/i.exec(words)
  if(providerLogo){
   if(providerLogo[1]){
    const offset=words.toLowerCase().lastIndexOf(providerLogo[1].toLowerCase())
    add('Payments','Excluded',s.slice(offset),at+offset)
   }
   add('Branding','Constraint',s,at);continue
  }
  // A narrowly scoped aggregate-only export can coexist with a personal-data ban.
  if(/^(?:never|do not|must not) export personal data$/i.test(words)&&clauses(source).some(c=>/^export only aggregated sales totals$/i.test(c.quote))&&clauses(source).filter(c=>/\bexport\b/i.test(c.quote)).every(c=>/^(?:(?:never|do not|must not) export personal data|export only aggregated sales totals)$/i.test(c.quote))){
   add('Export privacy','Constraint',s,at);continue
  }
  const language=/\b(?:in|language is|language must be) (English|French|German|Spanish|Tamil|Kannada|Hindi|Telugu|Japanese|Arabic|Chinese|Portuguese)\b/i.exec(words)
  if(language&&/\b(?:dashboard|website|app|interface|language|portal|report)\b/i.test(words)){
   const offset=s.toLowerCase().lastIndexOf(language[0].toLowerCase())
   if(/\b(?:not|never|without|avoid|exclude|no)\b/i.test(words)){
    add('Language','Unclear',s,at)
    ask('Language','Which languages are permitted or prohibited?',9,'A language restriction must not be treated as a positive requirement.')
   }else if(/\b(?:or|maybe|optional|prefer|unless|if)\b/i.test(words)){
    add('Language','Unclear',s,at)
    ask('Language','Which language or languages should be supported?',8,'The language selection is not definitive.')
   }else if(offset>=0){
    const tail=s.slice(offset+language[0].length)
    const more=/^(?:\s*(?:,|and)\s*(?:English|French|German|Spanish|Tamil|Kannada|Hindi|Telugu|Japanese|Arabic|Chinese|Portuguese)\b)+/i.exec(tail)
    add('Language','Constraint',s.slice(offset,offset+language[0].length+(more?.[0].length||0)),at+offset)
   }
  }
  const wcag=/\bWCAG\s+(\d+(?:\.\d+)?)(?:\s+(A{1,3}))?\b/i.exec(words)
  if(wcag&&!['2.0','2.1','2.2'].includes(wcag[1])){
   add('Accessibility','Unclear',s,at)
   ask('Accessibility','Which published WCAG version and conformance level apply?',9,'The specified version is outside the supported WCAG 2.x versions.')
   continue
  }
  const access=/^(doctors?|receptionists?|admins?|patients?|staff|guests?|customers?) (can only|can|may|must not|cannot) (view|read|access) (patient records|appointment details|medical records|personal data)$/i.exec(words)
  if(access){
   add('Access rules','Constraint',s,at)
   const f=facts[facts.length-1]
   if(f?.quote===s)f.permission={actor:access[1].toLowerCase().replace(/s$/,''),action:'read',object:access[4].toLowerCase(),mode:/^(?:must not|cannot)$/i.test(access[2])?'deny':access[2].toLowerCase()==='can only'?'only':'allow'}
   continue
  }
  const notification=/^(?:if|when) (payment|upload|request|connection|delivery) fails,? notify (admins?|staff|customers?)$/i.exec(words)
  if(notification){
   add('Notification policy','Constraint',s,at)
   ask('Notification policy','Which notification channel and failure escalation policy apply?',8,'The trigger and recipient are explicit, but delivery details are not.')
   continue
  }
  // A runtime trigger is not an optional project feature. Preserve the whole rule.
  const retry=/^(?:if|when) (payment|upload|request|connection|delivery) fails,? retry (?:(at most|at least|exactly) )?((?:-?\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten) times?|once|twice)$/i.exec(words)
  if(retry){
   const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10}
   const token=retry[3].toLowerCase().replace(/ times?$/,'')
   const limit=token==='once'?1:token==='twice'?2:numbers[token]||Number(token)
   const valid=Number.isSafeInteger(limit)&&limit>=0
   add('Retry policy',valid?'Constraint':'Unclear',s,at)
   if(valid){
    const fact=facts[facts.length-1]
    if(fact?.quote===s)fact.condition={trigger:retry[1].toLowerCase()+' fails',action:'retry',limit,...(retry[2]?{operator:retry[2].toLowerCase()}: {})}
   }
   ask('Retry policy',valid?'What retry delay, duplicate-action protection and final failure behavior apply?':'What non-negative retry limit applies?',9,'Retry behavior needs explicit operational safeguards.')
   continue
  }
  // Validate explicit deadline clauses before general feature extraction.
  const due=/^(?:(?:the )?(?:final deadline|deadline)|due(?: by)?|deliver by|launch date is|we need it (?:by|before))\s*[: ]\s*(.+)$/i.exec(words)
  if(due){
   const token=due[1].trim().replace(/^is\s+/i,'')
   const parsed=launchDateKey('Launch date is '+token)||numericCalendarKey(token)
   if(/^yesterday$/i.test(token)){
    add('Timing','Unclear',s,at);ask('Timing','What future delivery date applies?',10,'Yesterday is already past.');continue
   }
   if(/^in\s+0+\s+(?:days?|weeks?|months?|hours?)$/i.test(token)){
    add('Timing','Unclear',s,at);ask('Timing','Is immediate delivery feasible, and what exact time applies?',9,'A zero-duration deadline needs confirmation.');continue
   }
   const dateLike=calendar.test(token)||numericDate.test(token)
   if(dateLike){
    const now=new Date(), today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())
    const valid=parsed?.year && Date.UTC(parsed.year,parsed.month-1,parsed.day)>=today
    if(!valid){
     add('Timing','Unclear',s,at)
     ask('Timing','What valid future delivery date should we plan for?',10,'The deadline is incomplete, invalid, ambiguous or already past.')
     continue
    }
   }
  }
  if(/^(?:please\s+)?(?:do not|don't|never|must not)\s+(?:store|save|log|transmit)\s+(?:user\s+)?(?:passwords?|credentials?|secrets?)\s+in\s+(?:plain[ -]?text|clear[ -]?text)$/i.test(words)){
   add('Security','Constraint',s,at);continue
  }
  if(/^(?:passwords?|credentials?|secrets?)\s+(?:must|shall)\s+(?:never|not)\s+be\s+(?:stored|saved|logged|transmitted)\s+in\s+(?:plain[ -]?text|clear[ -]?text)$/i.test(words)){
   add('Security','Constraint',s,at);continue
  }
  if(/\b(?:(?:encrypt|hash|store)\s+passwords?|passwords?\s+(?:must|shall)\s+be\s+(?:hashed|encrypted|stored))\s+(?:using|with)\s+(?:SHA[- ]?(?:1|256|512)|MD5)\b/i.test(words)){
   add('Security','Unclear',s,at);ask('Security','Can we use a salted password hashing algorithm such as Argon2id instead?',10,'A bare fast hash is unsuitable for password storage.');continue
  }
  if(/^budget\s*(?:is\s+|[:=]\s*)?\d[\d,]*(?:\.\d+)?\s+(?:USD|INR|EUR|GBP)$/i.test(words)){
   add('Budget','Constraint',s,at);continue
  }
  if(/^budget\s+(?:must not exceed|shall not exceed|at most|at least|exactly|maximum|minimum)\s+(?:USD|INR|EUR|GBP|[$₹£€])\s*\d[\d,]*(?:\.\d+)?$/i.test(words)){
   add('Budget','Constraint',s,at);continue
  }
  if(/^(?:do not|never|don't)\s+(?:store|save|log)\s+(?:credit card numbers?|card security codes?)$/i.test(words)){
   add('Security','Constraint',s,at);continue
  }
  if(/^encrypt passwords? (?:using|with) bcrypt$/i.test(words)){
   add('Security','Unclear',s,at);ask('Security','Should passwords be hashed with bcrypt rather than encrypted?',10,'bcrypt is a password hashing function.');continue
  }
  if(/^(?:the )?(?:app|website|site) must support screen readers$/i.test(words)){
   add('Accessibility','Constraint',s,at);continue
  }
  if(/^retain (?:logs|data|records) indefinitely$/i.test(words)){
   add('Retention','Unclear',s,at);ask('Retention','What retention justification and deletion policy apply?',9,'Indefinite retention needs explicit review.');continue
  }
  const availability=/^(?:availability|uptime)\s+(?:must be|shall be|of|is|target)?\s*(-?\d+(?:\.\d+)?)\s*%$/i.exec(words)
  if(availability){
   const valid=Number(availability[1])>=0&&Number(availability[1])<=100
   add('Availability',valid?'Constraint':'Unclear',s,at)
   ask('Availability',valid?'What measurement window and exclusions apply to uptime?':'What availability target between 0 and 100 percent applies?',9,'Availability requires a valid percentage and measurement window.');continue
  }
  if(/\b(?:store|retain|keep)\b.*\b(?:data|records|logs|files)\b.*-\s*\d+\s*(?:days?|weeks?|months?|years?)\b/i.test(words)){
   add('Retention','Unclear',s,at);ask('Retention','What non-negative retention period applies?',10,'Negative retention is invalid.');continue
  }
  if(/^(?:the\s+)?(?:website|site|app|page|API)\s+must\s+(?:load|respond)\s+within\s+-?\d+(?:\.\d+)?\s*(?:milliseconds?|seconds?|ms)$/i.test(words)){
   if(/within\s+(?:-\d+(?:\.\d+)?|0+(?:\.0+)?)(?=\s|ms|seconds?|milliseconds?)/i.test(words)){
    add('Performance','Unclear',s,at);ask('Performance','What positive response-time target applies?',9,'A zero latency target is not realistic.');continue
   }
   add('Performance','Constraint',s,at);ask('Performance','What device, network, workload and measurement percentile apply?',8,'A latency target needs reproducible measurement conditions.');continue
  }
  if(/^budget\s*(?:is\s+|[:=]\s*)?(?:[$₹£€]\s*)?-\s*\d/i.test(words)){
   add('Budget','Unclear',s,at);ask('Budget','What non-negative budget and currency apply?',9,'A negative project budget needs clarification.');continue
  }
  const capacity=/^(?:(?:must|should)\s+)?support\s+(?:(?:at least|at most|exactly)\s+)?(\d[\d,]*)\s+(?:concurrent\s+)?users?$/i.exec(words)
  if(capacity){
   const n=Number(capacity[1].replace(/,/g,''))
   add('Capacity',Number.isSafeInteger(n)&&n>0&&/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(capacity[1])&&/\bconcurrent\b/i.test(words)?'Constraint':'Unclear',s,at)
   ask('Capacity',n===0?'Is zero users intentional, or what capacity is required?':'What user capacity is required, and is it concurrent or total?',9,'Capacity needs a measurable load definition.')
   continue
  }
  if(launchDateKey(words)){
   add('Launch date','Constraint',s,at)
   continue
  }
  const namedDelivery=requiredContentDelivery.exec(words)
  const deliveryDate=namedDelivery||passiveRequiredContentDelivery.exec(words)
  if(deliveryDate&&launchDateKey('Launch date is '+deliveryDate[1])?.year){
   add('Content delivery','Constraint',s,at)
   if(namedDelivery)add('Responsibility','Owner',s,at)
   continue
  }
  if(namedLaunchApproval.test(words)&&!negative.test(words)&&!uncertainWords.test(words)){
   add('Approval','Constraint',s,at)
   continue
  }
  const priorReport=previousReport
  previousReport=(reportMention.test(words)||/^(?:build|create|set up|generate|prepare)\s+(?:an?|the)\s+report\b/i.test(words))&&!negative.test(words)&&!uncertainWords.test(words)
  const delivery=reportDelivery.exec(words)
  if(delivery&&(priorReport||/^report$/i.test(delivery[2])||!/^it$/i.test(delivery[2]))&&!uncertainWords.test(words)&&(!negative.test(words)||delivery[1])){
   const payload=delivery[3], payloadAt=words.length-payload.length
   const cadence=reportCadence.exec(payload)
   const beforeCadence=cadence?payload.slice(0,cadence.index).trimEnd():payload
   const leadClock=cadence&&reportClock.exec(beforeCadence)
   const recipientText=leadClock?beforeCadence.slice(0,leadClock.index).trimEnd():beforeCadence
   const recipient=/^to\s+(.+)$/i.exec(recipientText)
   if(recipient&&/\b(?:every|daily|weekly|monthly|at\s+\d)\b/i.test(recipient[1])){
    add('Report delivery','Unclear',s,at)
    ask('Report delivery','What is the report schedule for each recipient?',8,'The delivery wording could describe multiple schedules.')
    previousReport=true
    continue
   }
   const kind=delivery[1]?'Excluded':'Constraint'
   if((cadence&&(!recipientText||recipient))||(!cadence&&recipient)){
    if(!delivery[1]&&/^an?\s+/i.test(delivery[2])&&cadence)add('Report','Required',s,at)
    if(recipient&&(!cadence||!delivery[1])&&!/^(?:someone|anyone|tbd|the right person|whoever)$/i.test(recipient[1])){
     const recipientAt=payloadAt+recipientText.length-recipient[1].length
     add('Report recipient',kind,s.slice(recipientAt,recipientAt+recipient[1].length),at+recipientAt)
    }
    if(cadence){
     const scheduleAt=delivery[1]&&recipient?0:payloadAt+(leadClock?leadClock.index:cadence.index)
     add('Report schedule',kind,s.slice(scheduleAt),at+scheduleAt)
     if(!delivery[1])explicitReportDelivery=true
    }
    previousReport=true
    continue
   }
  }
  if(reportUploadExclusion.test(words)&&(explicitReportDelivery||priorReport||/\bthe (?:pdf )?report\b/i.test(words))){
   add('Report upload','Excluded',s,at)
   continue
  }
  // A short approval gate is independent of whether work was requested
  // earlier or later. Never commission the object just by naming the gate.
  const approvalGate=/^(?:the\s+)?(.{1,55}?)\s+(?:requires?|needs?)\s+(?:(?:written|prior|client|legal|security|management|final|formal|privacy|stakeholder|explicit|owner)\s+){0,3}(?:approval|sign[ -]?off|consent)$/i.exec(words)
  if(approvalGate&&taskIds(approvalGate[1]).length===1){
   add('Approval dependency','Constraint',s,at)
   ask('Approval dependency','Who provides the required approval, and how will it be recorded?',9,'Execution is conditional on an explicit approval prerequisite.')
   decisions.push({s,at,words,eligible:false,routeHere:false})
   continue
  }
  // Explicit prerequisites are constraints, not permission to execute immediately.
  if(/\b(?:(?:only )?after|not until|conditional on|subject to|depends on)\b/i.test(words)&&/\b(?:approval|approves?|sign[ -]?off|confirmation|confirms?|permission|consent)\b/i.test(words)){
   add('Approval dependency','Constraint',s,at)
   ask('Approval dependency','Who provides the required approval, and how will it be recorded?',9,'Execution is conditional on an explicit approval prerequisite.')
  }
  if(/^(?:take|see|use|look at|refer to|check out)\b.*\b(?:as (?:an? )?(?:inspiration|reference|example)|for inspiration)\b/i.test(words)||/\b(?:design|build|make|style|look|behave)\s+(?:it\s+)?(?:like|similar to|inspired by)\s+(?:Amazon|Uber|Airbnb|Netflix|our competitor|the reference)\b/i.test(words)){
   add('Reference','Unclear',s,at);continue
  }
  if(/^(?:our |their |a )?(?:competitors?|reference (?:site|app)|example (?:site|app))\s+(?:already )?(?:has|have|uses?|offers?|includes?|supports?)\b/i.test(words)){
   add('Reference','Constraint',s,at);continue
  }
  const retention=/\b(?:retain|retention|delete|purge|erase|keep|store)\b.*\b(?:days?|weeks?|months?|years?)\b/i.test(words)&&/\b(?:records?|data|submissions?|logs?|retention|files?)\b/i.test(words)
  const routeHere=route.test(s)
  const eligible=!negative.test(words)&&!uncertainWords.test(words)&&!/\b(?:or|either)\b/i.test(words)
  const owner=owns.test(words)&&!/^.{0,40}\b(?:can|could|will|would)\s+you\b/i.test(words)
  const role=uncertainWords.test(words)?'Unclear':negative.test(words)?'Excluded':/\b(?:or|either)\b/i.test(words)?'Unclear':'Required'
  const start=facts.length
  const entry={s,at,words,eligible,routeHere}
  decisions.push(entry)
  // A direct build command followed by a single named prerequisite is a
  // sequencing gate, not authorization to implement the prerequisite.
  const shortAfter=/^(?:please\s+)?((?:add|build|implement|create|include|support|set up|enable)\s+.{1,60}?)\s+(?:only\s+)?after\s+(?:the\s+)?(.{1,50})$/i.exec(words)
  const shortTask=shortAfter&&(bareUploadOperand.test(shortAfter[2])||taskTerms.some(([,re])=>new RegExp('^(?:'+re.source+')$','i').test(shortAfter[2])))
  if(taskRelation&&source[at+s.length]!=='?'&&taskRelation(s)&&!gatePattern.test(s)){
   add('Task dependency','Constraint',s,at)
   continue
  }
  const simpleGate=/^(?:the\s+)?(.{1,60}?)\s+requires?\s+(?:the\s+)?(.{1,50})$/i.exec(words)
  const exactOperand=part=>bareUploadOperand.test(part.trim())||taskTerms.some(([,re])=>new RegExp('^(?:'+re.source+')
  // Explicit external prerequisites are not builder tasks. Recognize narrow
  // review/availability gates without inventing a prerequisite feature.
  const external=gate&&/^(?:the\s+)?((?:security|legal|privacy|compliance|client|stakeholder|design|technical) review|identity provider)(?: being ready)?$/i.exec(gate[2])
  if(external&&source[at+s.length]!=='?'&&!/\b(?:not|never|without|unless|maybe|optional|or)\b/i.test(words)){
   const left=dependencyIds(gate[1])
   if(left.length===1&&gate[1].length<=60){
    entry.externalGate={task:left[0],prerequisite:external[1].toLowerCase()}
    entry.eligible=false
    add('Task dependency','Constraint',s,at)
    if(/^(?:add|build|implement|create|include|support|set up|enable)\b/i.test(gate[1]))add(left[0],'Required',s,at)
    continue
   }
  }
  if(gate&&!/\b(?:not|never|without|unless|maybe|optional|or)\b/i.test(words)){
   const left=dependencyIds(gate[1]),right=dependencyIds(gate[2])
   if(left.length===1&&right.length===1&&left[0]!==right[0]){
    entry.gate={task:left[0],requires:right[0]}
    add('Task dependency','Constraint',s,at)
    // The gate does not commission its prerequisite. An explicit command on
    // the left may commission that task; ordinary mentions never do.
    if(/^(?:add|build|implement|create|include|support|set up|enable)\b/i.test(gate[1]))add(left[0],'Required',s,at)
    continue
   }
  }
  const bareUploadCommand=/^(?:please\s+)?(?:(no|without|(?:do not|don['’]t|never|must not)\s+(?:add|include|enable|support|implement|allow))|(?:add|include|enable|support|implement|allow))\s+(?:the\s+)?uploads$/i.exec(words)
  if(bareUploadCommand){
   add('File upload',source[at+s.length]==='?'?'Unclear':bareUploadCommand[1]?'Excluded':'Required',s,at)
   continue
  }
  const context=(id)=>add(id,eligible?'Constraint':role==='Required'?'Unclear':role,s,at)
  if(owner)add('Responsibility',role==='Required'?'Owner':'Unclear',s,at)
  if(retention)context('Retention')
  if(/\b(?:audit logs?|audit trails?)\b/i.test(words)&&/\b(?:export|maintain|keep|record|retain|enable|track)\b/i.test(words))context('Audit log')
  if(/\b(?:support|available in|translated into|languages?\s*:)\s+(?:English|Tamil|Hindi|French|Spanish|German|Kannada|Telugu|Malayalam|Arabic)\b/i.test(words))context('Languages')
  if(/\b(?:work|works|operate|available|usable|function)\s+offline\b/i.test(words))context('Offline')
  if(/\bWCAG\s+\d(?:\.\d)?(?:\s+A{1,3})?\b/i.test(words))context('Accessibility')
  if(releaseCount.test(words))add('Pages','Unclear',s,at)
  if(routeHere)context('Form destination')
  if(approves.test(words))context('Booking approval')
  else if(humanApproval.test(words)||passiveApproval.test(words))context('Approval')
  const page=namedPage.exec(words)||requiredNamedPage.exec(words)
  const custom=page&&!knownPage.test(page[1])&&!pageCount.test(page[1])
  const pageStart=custom?page[0].lastIndexOf(page[1]):-1
  const pageEnd=custom?pageStart+page[1].length:-1
  if(custom){
   const label=role==='Required'&&/\b(?:already exists?|is already (?:live|built))\b/i.test(words.slice(pageEnd))?'Unclear':role
   add('Custom page',label,label==='Required'?s.slice(pageStart,pageEnd):s,at+(label==='Required'?pageStart:0))
  }
  if(eligible&&!words.endsWith('?')&&/\bvisitors? (?:can|must|should|will|need to|needs to) (?:be able to )?(?:see|view|read|browse|compare|find|learn|check|explore|request|submit|contact|watch|join|apply|register|buy|order|sign|book|reserve|download)\b/i.test(words))context('Visitor goal')
  if(windowRule.test(words)&&hours.test(words))context('Availability')
  if(datasets.test(words))context('Data source')
  if(criteria.test(words)&&!/\b(?:TBD|unknown|unspecified|not decided)\b/i.test(words))context('Acceptance')
  if(/\b(?:staff|admins?|members?|employees?|clients?|customers?|managers?|teachers?|students?)\b.{0,28}\b(?:sign[ -]?in|log[ -]?in|access)\b/i.test(words))context('Access rules')
  // A contact form or gallery is not automatically a named page.
  const namedPages=words.replace(/\b(?:contact|enquiry|signup|registration|feedback) forms?\b/gi,'').replace(/\b(?:photo|image) galler(?:y|ies)\b/gi,'')
  if(/\bpages?\b/i.test(namedPages)&&(namedPages.match(pageName)||[]).length>=2&&!/\b(?:with a|with an|form and a|a gallery)\b/i.test(words))context('Page details')
  for(const v of words.matchAll(vague)){
   const runtimeSpeed=/^quickly$/i.test(v[0])&&/\b(?:deliver messages|respond|load|render|process requests)\s+$/i.test(words.slice(0,v.index))
   const isDate=!runtimeSpeed&&dateWord.test(v[0])
   add(isDate?'Timing':'Quality','Unclear',v[0],at+v.index)
  }
  const collect=/\b(?:collects?|captures?|asks? for|records?|fields?\s*(?:include|are|:))\s*(.*)/i.exec(words)
  const inline=/\b(?:forms?\s+(?:with|requiring)|include)\s+(.+?)\s+fields?\b/i.exec(words)
  const shorthand=(fieldContext || /^(?:no|not|never|without|exclude|except)\s+(?:an? |the )?(?:(?:credit |debit )?card numbers?|(?:home|postal|shipping) address(?:es)?)\b/i.test(words)) && /^(?:no|not|never|without|exclude|except)\s+(?:an? |the )?(?:phone|mobile|e-?mails?|names?|messages?|company|(?:home |postal |shipping )?address(?:es)?|(?:credit |debit )?card numbers?)\b/i.test(words)
  const collection=(collect?.[1]||inline?.[1]||(shorthand?words:'')).split(/\b(?:and )?(?:send|use|route|forward|deliver|email to|enable|add|display|show|or send)\b/i)[0]
  const names=fieldNames.filter(([,re])=>re.test(collection))
  for(const [field] of names)add('Contact fields',role,s,at,field)
  // Only bare field names in an unconditional passive prohibition; actor-
  // scoped and conditional clauses need separate evidence, not global bans.
  const passiveCollection=/^(?:(?:the\s+)?(names?|email(?: address(?:es)?)?|phone(?: numbers?)?|mobile(?: numbers?)?|(?:credit |debit )?card numbers?|(?:home |postal |shipping )?address(?:es)?)\s+(?:must|shall|may)\s+not be collected|no\s+(names?|email(?: address(?:es)?)?|phone(?: numbers?)?|mobile(?: numbers?)?|(?:credit |debit )?card numbers?|(?:home |postal |shipping )?address(?:es)?)\s+(?:may|must|shall)\s+be collected)$/i.exec(words)
  if(passiveCollection)for(const [field,re] of fieldNames)if(re.test(passiveCollection[1]||passiveCollection[2]))add('Contact fields','Excluded',s,at,field)

  fieldContext=!!names.length
  const paymentEmail=/\bpayment\s+(?:(?:confirmation|notification)\s+)?e-?mails?\b/i.exec(words)
  const emailSend=/\b(?:send|deliver|sending)\s+(?:(?:confirmation|notification|reminder|marketing|payment(?:\s+(?:confirmation|notification))?)\s+)?(?:e-?mails?|(?:notifications?|reminders?)\s+(?:by|via)\s+e-?mail)\b/i
  const reminderQuestion=(s.endsWith("?")||/^[ \t]*\?/.test(source.slice(at+s.length)))&&/^(?:please\s+)?(?:include|send|provide|add|enable|schedule|set up)\s+(?:\w+\s+){0,2}reminders?\b/i.test(words)
  if(reminderQuestion){add('Reminders','Unclear',s,at);continue}
  const reminderAction=/\b(?:send|provide|schedule|set up|enable|add)\b[^.!?]*\breminders?\b/i.test(words)
  if(/^(?:no|without)\s+outbound\s+e-?mail$/i.test(words)||emailSend.test(words)||reminderAction&&emailReminderChannel.test(words)||negative.test(words)&&/\b(?:use|via|by|over|using)\s+e-?mail\b/i.test(words))add('Outbound email',role,s,at)
  if(smsProhibition.test(words))add('Outbound SMS','Excluded',s,at)
  if(reminderAction)add('Reminders',role,s,at)
  const sharedOptional=optionalFeatureList(words)
  for(const [id,re] of terms) {
   if(owner&&['Report','Design'].includes(id))continue
   if(retention&&['Timing','Store'].includes(id))continue
   if(id==='Timing'&&/\b(?:retention|delete after|keep (?:the )?(?:data|records)|retain|opening hours|open \d|warranty|free trial|per week)\b/i.test(words)&&!/\b(?:launch|deliver|due|deadline)\b/i.test(words))continue
   if(id==='Booking'&&/\bcancel (?:their |a |the )?(?:bookings?|appointments?|reservations?)\b/i.test(words))continue
   if(id==='Booking'&&approves.test(words)&&!/\b(?:add|create|build)\b/i.test(words))continue
   for(const hit of words.matchAll(new RegExp(re.source,'gi'))){
    if(facts.length>=140){limited=true;break}
    if(custom&&hit.index>=pageStart&&hit.index+hit[0].length<=pageEnd&&!constraintIds.has(id))continue
    // A booking noun modifying a reminder does not commission or
    // prohibit the separate capability to make a booking.
    if(id==='Booking'&&reminderAction&&/^\s+reminders?\b/i.test(words.slice(hit.index+hit[0].length)))continue
    // Explicit order-history storage is a data policy, not a storefront.
    if(id==='App'&&/^platform$/i.test(hit[0])&&/\bwebsite\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^\s+(?:all |the )?(?:user |client |raw )?(?:telemetry|analytics|clickstream)\b/i.test(words.slice(hit.index+hit[0].length)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^(?:please\s+)?(?:(?:do not|don't|don’t|never|must not)\s+)?store\s+(?:(?:the|any|all)\s+)?order histor(?:y|ies)$/i.test(words))continue
    if(id==='Payments'&&paymentEmail&&hit.index===paymentEmail.index)continue
    if(id==='Login'&&/^sign[ -]?up$/i.test(hit[0])&&/\b(?:on|during|at)\s*$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^e-?commerce$/i.test(hit[0])&&/\bstore\b/i.test(words))continue
    // A named feature followed by 'system' is one deliverable, not a second app.
    if(id==='App'&&/^systems?$/i.test(hit[0])&&/\b(?:log[ -]?in|sign[ -]?in|authentication|notifications?|booking|appointment|reservation)\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='App'&&/^system$/i.test(hit[0])&&approves.test(words))continue
    if(id==='App'&&/^api$/i.test(hit[0])&&(datasets.test(words)||/^(?:the )?api response time (?:must|shall) be /i.test(words)))continue
    // A report as a deliverable differs from a verb such as "report errors".
    // Require an explicit deliverable command, passive requirement or direct exclusion.
    if(id==='Report'){
     const before=words.slice(0,hit.index),after=words.slice(hit.index+hit[0].length)
     const commission=/\b(?:build|create|set up|generate|prepare|produce|design|make|develop|add|include|implement|provide)\s+(?:(?!to\b|and\b|or\b|can\b|must\b|should\b|will\b|not\b)(?:[a-z][a-z'-]{0,28}|\d{1,3})\s+){0,6}$/i.test(before)
     const stated=/^\s*(?:is|are)\s+(?:explicitly\s+)?(?:required|needed|not required|not needed)\b|^\s*(?:must|shall|should)\s+(?:not\s+)?be\s+(?:generated|created|prepared|produced|included)\b/i.test(after)
     const excluded=/^\s*(?:no|without|exclude|omit|skip)\s+(?:(?:a|an|the|weekly|monthly|daily|pdf|automated)\s+){0,5}$/i.test(before)&&!/^\s+(?:sharing|sending|delivery|access|upload)/i.test(after)
     const tentative=/^(?:(?:we|i|they|the client)\s+)?(?:may|might|could)\s+(?:need|want|request)\s+(?:(?:an?|the|automated|scheduled|weekly|monthly|daily|pdf|sales)\s+){0,4}$/i.test(before)&&!after.trim()
     if(tentative){add('Report','Unclear',s,at);continue}
     const declared=/^(?:the client|our client|we)\s+(?:requires?|needs?)\s+(?:a |an |the )?(?:dedicated |automated |scheduled )?$/i.test(before)&&/^\s+generation\s+(?:module|feature|service)\b/i.test(after)
     if(!commission&&!stated&&!excluded&&!declared)continue
    }
    if(id==='Design'&&datasets.test(words)&&/^spreadsheet/i.test(hit[0]))continue
    if(id==='App'&&/^platform$/i.test(hit[0])&&/\bwebsite\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^\s+(?:all |the )?(?:user |client |raw )?(?:telemetry|analytics|clickstream)\b/i.test(words.slice(hit.index+hit[0].length)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/\bstore\s+(?:(?:a|an|the|all|any|user|session|customer|client)\s+)*(?:data|personal|order details|contact details|submissions|emails?|responses|files|cookies?|tokens?|credentials?|passwords?|records?|logs?|preferences?|settings?)\b/i.test(words))continue
    if(id==='Timing'&&/^if .{1,85}\boutage (?:exceeding|lasting|longer than|over) .{1,38}\b(?:seconds?|minutes?|hours?|days?),\s*fall ?back to /i.test(words)&&hit.index<words.indexOf(','))continue
    if(id==='Timing'&&/\bWCAG\s*$/i.test(words.slice(0,hit.index)))continue
    if(id==='Timing'&&/[$₹£€]\s*$/.test(words.slice(0,hit.index)))continue
    if(id==='App'&&/^(?:portal|app|platform|system)$/i.test(hit[0])&&
      /\b(?:on|in|through|via)\s+(?:the|this|our|your)\s*$/i.test(words.slice(0,hit.index))&&
      /^(?:please\s+)?(?:do not|don't|don’t|never)\s+(?:take|accept|process|enable|offer|support|allow)\s+[^.;]{0,70}\b(?:payments?|checkout)\b/i.test(words))continue
    if(id==='App'&&/^system$/i.test(hit[0])&&/^(?:however, )?(?:the |our )?system architecture (?:must|should|shall) (?:guarantee )?support (?:for )?(?:up to |at least )?\d+ concurrent users\b/i.test(words)){
     add('Capacity','Constraint',s,at);continue
    }
    // A quality statement about the existing system does not order a new app.
    if(id==='App'&&/^system$/i.test(hit[0])&&/^(?:the |our )?system (?:must|should|shall) (?:feel|look|seem) \w+/i.test(words)){
     add('Quality','Unclear',s,at);continue
    }
    let kind=sharedOptional.has(id)?'Unclear':kindFor(id,hit,words,owner)
    // Resolve a parallel omission only when its predicate is explicit.
    if(kind==='Required'&&/^(?:the )?$/i.test(words.slice(0,hit.index))&&/^\s+(?:is|are) not$/i.test(words.slice(hit.index+hit[0].length))){
     const prior=source.slice(Math.max(0,at-100),at)
     kind=/\b(?:is|are) (?:required|needed|included|allowed),?\s+but\s+$/i.test(prior)?'Excluded':'Unclear'
    }
    if(!(id==='Data migration'&&kind==='Excluded'&&/out of scope for phase \d+$/i.test(words))&&restricted.test(words.slice(hit.index+hit[0].length))&&restricted.test(words.slice(hit.index+hit[0].length).split(/\b(?:and|with|including|without)\b/i)[0]))kind='Unclear'
    if(kind==='Context'){add('Existing work','Constraint',s,at);continue}
    if(owner&&!constraintIds.has(id)&&kind==='Constraint')continue
    if(!owner && kind==='Required' && /^(?:contact|reach|send (?:it|the files)|email) (?:us|me|at)\b/i.test(words))continue
    if(id==='Login'&&kind==='Required'&&!loginAudience(words)&&/^(?:only |the )?(?:staff|admins?|members?|employees?|clients?|customers?|managers?|teachers?|students?)\b/i.test(words))continue
    // Keep exact role-qualified Export clauses intact for later comparison.
    const exportRole = (id==='Export' ? scopedExportRole(words,kind)||(kind==='Required'&&explicitExportAllow(words)?.role) : '')||explicitScope(id,words)
    if(id==='Chat'&&kind==='Required'){
     const audience=/^\s+for (?:all )?[a-z -]{1,35} (?:visitors|users|customers|members)$/i.exec(words.slice(hit.index+hit[0].length))
     if(audience){
      add(id,kind,s.slice(hit.index),at+hit.index);continue
     }
    }
    const exact=kind==='Required'||(kind==='Constraint'&&['Technology','Layout','Pages'].includes(id))
    const fullFeature=['File upload','Password reset','Cancellation','Wishlist','Report'].includes(id)
    // Preserve individual quantity offsets in coordinated bound clauses, even
    // when the clause's negation initially makes a quantity uncertain.
    const scopedPageToken=id==='Pages'&&/\b(?:at least|at most|minimum|maximum|no more than|no fewer than|exactly|more than|less than|fewer than|up to)\b/i.test(words)&&[...words.matchAll(new RegExp(pageCount.source,'gi'))].length>1
    add(id,kind,(exact&&!fullFeature&&!exportRole||scopedPageToken)?hit[0]:s,(exact&&!fullFeature&&!exportRole||scopedPageToken)?at+hit.index:at)
   }
  }
  // Preserve explicit user actions outside the predefined feature vocabulary.
  // Only complete, positive actor/action phrases qualify. Other phrases need review.
  if(facts.length===start&&eligible){
   const action=/^(?:the |our )?(?:users?|visitors?|customers?|members?|applicants?|employees?|students?|staff|admins?|patients?|subscribers?|editors?)\s+(?:must|should|can|will|need to|needs to)\s+(?:be able to\s+)?(?:change|edit|update|submit|upload|view|read|download|request|compare|select|choose|track|save|share|approve|reject|manage|create|remove|delete|report|invite|join|access|print|browse)\s+\S.{0,250}$/i.test(words)
   if(action)add('User action','Required',s,at,'Action '+(facts.filter(f=>f.id==='User action').length+1))
  }
  if(facts.length===start && !/^(\W*client (?:note|request|message|brief|email):|\W*request:)$/i.test(words))add('Review wording','Unclear',s,at)
 }
 if(limited){
  // A later exclusion may have been lost. Do not issue a partial checklist.
  return {limited:true,facts:[],gaps:['Shorter request'],tasks:[],questions:[],choices:[]}
 }
 const active=id=>facts.some(f=>f.id===id&&f.kind==='Required')
 const present=(id,kind)=>facts.some(f=>f.id===id&&f.kind===kind)
 const confirmed=re=>decisions.some(c=>c.eligible&&re.test(c.words))
 // A global prohibition covers explicitly named storage fields, even if a different field is requested.
 if(facts.some(f=>f.id==='Data storage'&&f.kind==='Excluded'&&!f.field)){
  for(const f of facts.filter(f=>f.id==='Data storage'&&f.kind==='Required'&&f.field)){
   f.kind='Unclear';f.conflict=true
   ask(findingKey(f),'The request prohibits storing data or names. Is storage of '+f.field+' permitted?',11,'A global storage restriction covers this named field.')
  }
 }
 // Hold explicit named integration commands, not independent payment tasks.
 if(present('External APIs','Excluded')&&!present('Payments','Excluded')){
  let affected=false
  for(const c of decisions.filter(c=>c.eligible&&/^(?:please\s+)?integrate\s+(?:Stripe|PayPal|Razorpay)$/i.test(c.words))){
   for(const f of facts.filter(f=>f.id==='Payments'&&f.kind==='Required'&&f.at>=c.at&&f.at+f.quote.length<=c.at+c.s.length)){
    f.kind='Unclear';f.at=c.at;f.quote=c.s;affected=true
   }
  }
  if(affected)ask('Payments','How should the named payment integration work without external APIs, or is an exception permitted?',11,'The provider is requested but the integration method must respect the explicit external API exclusion.')
 }
 // Match only direct recurring deliveries with the same explicit object and payload.
 const deliveryKey=q=>{
  const m=reportDelivery.exec(q)
  return m&&/^an?\s+/i.test(m[2])&&reportCadence.test(m[3])?[m[2],m[3]].map(v=>v.toLowerCase().replace(/\s+/g,' ').trim()).join('\0'):''
 }
 const globalEmailBan=facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'&&/^(?:do not|don't|don’t|never)\s+(?:send|deliver)\s+(?:any\s+)?e-?mails?$/i.test(f.quote))
 for(const positive of facts.filter(f=>f.id==='Report'&&f.kind==='Required'&&deliveryKey(f.quote))){
  const key=deliveryKey(positive.quote)
  const denies=facts.filter(f=>f.id==='Report schedule'&&f.kind==='Excluded'&&deliveryKey(f.quote)===key)
  const emailed=/^(?:please\s+)?email\s/i.test(positive.quote)||/\bemail\s+report\b/i.test(positive.quote)
  if(!denies.length&&!(emailed&&globalEmailBan))continue
  const sameClause=facts.filter(f=>f.id==='Report schedule'&&f.kind==='Constraint'&&f.at>=positive.at&&f.at+f.quote.length<=positive.at+positive.quote.length)
  for(const f of [positive,...denies,...sameClause]){f.kind='Unclear';f.conflict=true}
  const q=denies.length?'The same recurring report delivery is requested and prohibited. Should it be sent?':'The email report is requested but sending email is prohibited. Which delivery channel is permitted?'
  const reason=denies.length?'Recipient and schedule match in both commands.':'The request explicitly rules out its proposed delivery channel.'
  ask('Report',q,11,reason);ask('Report schedule',q,11,reason)
 }
 const revokedRoute=decisions.some(c=>negative.test(c.words)&&/\b(?:submissions|entries|responses|leads)\b/i.test(c.words)&&/\b(?:send|route|forward|deliver)\b/i.test(c.words))
 if(revokedRoute)for(const f of facts)if(f.id==='Form destination'&&f.kind==='Constraint')f.kind='Unclear'
 // Hold only the explicit SMS reminder clause; other confirmed channels may remain.
 if(present('Outbound SMS','Excluded')){
  const affected=facts.filter(f=>f.id==='Reminders'&&f.kind==='Required'&&smsReminderChannel.test(f.quote))
  if(affected.length){
   affected.forEach(f=>{f.kind='Unclear';f.conflict=true;for(const g of facts)if(g.id==='Outbound email'&&g.kind==='Required'&&g.at===f.at&&g.quote===f.quote)g.kind='Unclear'})
   // Keep both clauses in the conflict record. Only block the whole task group
   // when there is no separately confirmed reminder channel.
   recordConflict('SMS reminder channel',[...affected,...facts.filter(f=>f.id==='Outbound SMS'&&f.kind==='Excluded')],facts.some(f=>f.id==='Reminders'&&f.kind==='Required')?[]:['Reminders'],'SMS is both requested and explicitly prohibited.')
   ask('Reminders','The request specifies and prohibits SMS reminders. Which channel is permitted?',11,'One channel is both requested and excluded.')
  }
 }
 // A channel-specific prohibition need not ban reminders using a different channel.
 const reminderAllows=facts.filter(f=>f.id==='Reminders'&&f.kind==='Required')
 for(const deny of facts.filter(f=>f.id==='Reminders'&&f.kind==='Excluded')){
  const channels=reminderChannels(deny.quote)
  if(channels.length&&reminderAllows.length&&reminderAllows.every(f=>!reminderChannels(f.quote).some(c=>channels.includes(c))))deny.kind='Constraint'
 }
 const emailProhibited=present('Outbound email','Excluded')
 const conflictChannel=emailProhibited&&facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&emailReminderChannel.test(f.quote))
 const reminderOnlyEmailConflict=conflictChannel&&facts.filter(f=>f.id==='Outbound email'&&f.kind==='Required').every(f=>emailReminderChannel.test(f.quote))
 if(conflictChannel){
  for(const f of facts)if(f.id==='Reminders'&&f.kind==='Required'&&emailReminderChannel.test(f.quote))f.kind='Unclear'
  missing('Reminder channel','The request specifies and prohibits email reminders. Which channel is permitted?',11,'One channel is both requested and excluded.')
 }
 // Compare only explicitly stated total budgets in the same currency.
 const totalBudgets=facts.filter(f=>f.id==='Budget'&&f.kind==='Constraint'&&/\b(?:total budget|overall budget|maximum budget|budget)\b/i.test(f.quote)&&!/\b(?:per|monthly|annual|phase|deposit|remaining|range|between|from|or)\b/i.test(f.quote))
 const budgetValue=f=>{
  const m=f.quote.match(/(₹|\$|£|€|\bINR|\bUSD|\bEUR|\bGBP|\bRs\.?)\s*(\d[\d,]*(?:\.\d+)?)(k)?/i)
  if(!m){
   const suffix=f.quote.match(/\b(\d[\d,]*(?:\.\d+)?)\s+(USD|INR|EUR|GBP)\b/i)
   return suffix?{currency:suffix[2].toUpperCase(),value:Number(suffix[1].replace(/,/g,''))}:null
  }
  const currency= /^(?:₹|inr|rs\.?)/i.test(m[1])?'INR':/^(?:\$|usd)/i.test(m[1])?'USD':m[1]==='£'?'GBP':m[1]==='€'?'EUR':m[1].toUpperCase()
  return {currency,value:Number(m[2].replace(/,/g,''))*(m[3]?1000:1)}
 }
 const currencies=new Set(totalBudgets.map(f=>budgetValue(f)?.currency).filter(Boolean))
 if(currencies.size>1)ask('Budget','Which currency is authoritative, and are these separate budgets?',10,'Amounts in different currencies cannot be compared without an agreed conversion basis.')
 for(const currency of currencies){
  const bounds=totalBudgets.filter(f=>budgetValue(f)?.currency===currency).map(f=>({f,n:budgetValue(f).value,op:/\b(?:at most|maximum|must not exceed|shall not exceed)\b/i.test(f.quote)?'at most':/\b(?:at least|minimum)\b/i.test(f.quote)?'at least':'exactly'}))
  const affected=incompatibleBounds(bounds)
  if(affected.length){
   affected.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
   ask('Budget','The stated budget amounts differ. Which total budget applies?',10,'The budget constraints have no common feasible amount.')
  }
 }
 const permissions=facts.filter(f=>f.permission)
 for(const f of permissions)for(const g of permissions){
  const a=f.permission,b=g.permission
  if(a.actor===b.actor&&a.action===b.action&&((a.object===b.object&&(a.mode==='deny')!==(b.mode==='deny'))||(a.object!==b.object&&a.mode==='only'&&b.mode!=='deny'))){
   f.kind=g.kind='Unclear';f.conflict=g.conflict=true
   ask('Access rules','Which access permission applies to '+a.actor+' for '+a.object+'?',10,'The stated permissions overlap a prohibition or an exclusive resource restriction.')
  }
 }
 const retryPolicies=facts.filter(f=>f.id==='Retry policy'&&f.condition)
 for(const trigger of new Set(retryPolicies.map(f=>f.condition.trigger))){
  const group=retryPolicies.filter(f=>f.condition.trigger===trigger)
  const affected=incompatibleBounds(group.map(f=>({f,n:f.condition.limit,op:f.condition.operator||'exactly'})))
  if(affected.length){
   affected.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
   ask('Retry policy','Which retry limit applies to '+trigger+'?',10,'The same runtime trigger has different retry limits.')
  }
 }
 const retentionRules=facts.filter(f=>f.id==='Retention'&&f.kind==='Constraint').map(f=>({f,m:/^(delete|retain) (?:all )?personal data (?:after|for) (\d+) days?$/i.exec(f.quote)})).filter(x=>x.m)
 for(const a of retentionRules)for(const b of retentionRules)if(a.m[1].toLowerCase()==='delete'&&b.m[1].toLowerCase()==='retain'&&Number(a.m[2])<Number(b.m[2])){
  a.f.kind=b.f.kind='Unclear';a.f.conflict=b.f.conflict=true
  ask('Retention','Which personal-data retention period applies?',10,'Deletion precedes the required retention period.')
 }
 // Compare explicit concurrent capacity bounds without treating minima as exact values.
 const capacityTargets=facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint')
 const implicitCapacity=capacityTargets.filter(f=>!/\b(?:at least|at most|exactly)\b/i.test(f.quote))
 if(capacityTargets.length>1&&implicitCapacity.length){
  const amounts=new Set(capacityTargets.map(f=>Number(f.quote.match(/(\d[\d,]*)\s+concurrent users?/i)?.[1].replace(/,/g,''))))
  if(amounts.size>1){
   implicitCapacity.forEach(f=>{f.kind='Unclear'})
   ask('Capacity','Is the unqualified concurrent-user target a minimum, maximum or exact value?',10,'Different capacity targets need explicit scope before reconciliation.')
  }
 }
 const capacityBounds=facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint').map(f=>{
  const m=f.quote.match(/\b(at least|at most|exactly)\s+(\d[\d,]*)\s+concurrent users?\b/i)
  return m?{f,op:m[1].toLowerCase(),n:Number(m[2].replace(/,/g,''))}:null
 }).filter(Boolean)
 const incompatibleCapacity=incompatibleBounds(capacityBounds)
 if(incompatibleCapacity.length){
  incompatibleCapacity.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
  ask('Capacity','The minimum concurrent capacity exceeds the maximum. Which bound applies?',11,'The explicit capacity bounds cannot both hold.')
 }
 // Associate page constraints with an explicitly named deliverable; use
 // a single unambiguous project only for a short, unqualified follow-up.
 const pageScope=text=>{
  const ids=[]
  if(/\b(?:website|web site|site|landing page)\b/i.test(text))ids.push('Website')
  if(/\b(?:brochure|poster|leaflet|flyer)\b/i.test(text))ids.push('Design')
  if(/\b(?:app|application)\b/i.test(text))ids.push('App')
  if(/\b(?:store|catalogue|catalog)\b/i.test(text))ids.push('Store')
  return ids.length===1?ids[0]:''
 }
 const possiblePageScopes=[...new Set(facts.filter(f=>f.kind==='Required'&&['Website','Design','App','Store'].includes(f.id)).map(f=>f.id))]
 const pageFacts=facts.filter(f=>f.id==='Pages')
 // For a coordinated clause, bind only a grammatical quantity phrase to
 // its directly named noun, never to whichever deliverable happens to be nearest.
 // Extend the source span so that the classification can be verified in-place.
 const pageObject='(?:mobile app(?:lication)?|web app(?:lication)?|website|web site|landing page|site|app(?:lication)?|brochure|poster|leaflet|flyer|(?:online )?store|catalogue|catalog)'
 const adjacentPageObject=(f,c)=>{
  const offset=f.at-c.at,end=offset+f.quote.length
  const before=c.quote.slice(0,offset),after=c.quote.slice(end)
  if(offset<0||c.quote.slice(offset,end)!==f.quote)return null
  let left=null,right=null
  if(/-pages?$/i.test(f.quote)){
   const m=new RegExp('^\\s+('+pageObject+')\\b','i').exec(after)
   if(m)right={scope:pageScope(m[1]),start:offset,end:end+m[0].length}
  }else{
   const m=new RegExp('^\\s+for\\s+(?:(?:the|a|an)\\s+)?('+pageObject+')\\b','i').exec(after)
   if(m&&!new RegExp('^\\s+(?:and|or)\\s+(?:(?:the|a|an)\\s+)?'+pageObject+'\\b','i').test(after.slice(m[0].length)))right={scope:pageScope(m[1]),start:offset,end:end+m[0].length}
  }
  const m=new RegExp('\\b('+pageObject+')\\s+with\\s*$','i').exec(before)
  if(m&&!/\b(?:and|or)\s*$/i.test(before.slice(0,m.index)))left={scope:pageScope(m[1]),start:m.index,end}
  if(left&&right&&left.scope!==right.scope)return null
  return right||left
 }
 for(const f of pageFacts){
  const c=clauseOf(f),explicit=pageScope(c.quote)
  // Compound clauses with mixed bound language need explicit clarification;
  // the existing clause-wide bound parser cannot safely assign two operators.
  const compoundBounds=/\b(?:at least|at most|maximum|minimum|max|min|up to|no more than|no fewer than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\b/i
  const local=!explicit&&!compoundBounds.test(c.quote)?adjacentPageObject(f,c):null
  if(local?.scope){
   f.scope=local.scope;f.at=c.at+local.start;f.quote=c.quote.slice(local.start,local.end)
  }else f.scope=explicit||(possiblePageScopes.length===1?possiblePageScopes[0]:'')
 }
 const launchTargets=()=>{const ids=['Website','App','Store'].filter(id=>facts.some(f=>f.id===id&&f.kind==='Required'));return ids.length===1?ids:[]}
 // Compare only equivalent launch milestones with comparable dates.
 const launches=facts.filter(f=>f.id==='Launch date'&&f.kind==='Constraint')
 const contradictoryLaunches=launches.filter(f=>{
  const a=launchDateKey(f.quote)
  return launches.some(g=>{
   const b=launchDateKey(g.quote)
   return a&&b&&(a.month!==b.month||a.day!==b.day||a.year!==null&&b.year!==null&&a.year!==b.year)
  })
 })
 if(contradictoryLaunches.length){
  contradictoryLaunches.forEach(f=>{f.kind='Unclear';f.conflict=true})
  // The integrated product has a separate Launch readiness item. Keep the
  // original standalone classifier contract for historical regression consumers.
  recordConflict('Launch dates',contradictoryLaunches,separateReleaseDates?['Launch']:launchTargets(),'The same launch has incompatible dates.')
  ask('Launch date','The stated launch dates differ. Which launch date applies?',11,'Multiple explicit dates refer to the same launch milestone.')
 }
 // Compare only a resolved launch with an explicit, year-qualified required
 // content delivery date. Optional content and deadlines phrased as "by" do not qualify.
 if(launches.length&&!contradictoryLaunches.length&&facts.some(f=>f.id==='Website'&&f.kind==='Required')){
  const dayValue=d=>d?.year?Date.UTC(d.year,d.month-1,d.day):NaN
  const launch=launches.find(f=>launchDateKey(f.quote)?.year)
  const launchDay=dayValue(launch&&launchDateKey(launch.quote))
  const late=facts.filter(f=>f.id==='Content delivery'&&f.kind==='Constraint').filter(f=>{
   const date=(requiredContentDelivery.exec(f.quote)||passiveRequiredContentDelivery.exec(f.quote))?.[1]
   return date&&dayValue(launchDateKey('Launch date is '+date))>launchDay
  })
  if(late.length){
   for(const f of [launch,...late]){
    add('Launch schedule','Unclear',f.quote,f.at)
    facts[facts.length-1].conflict=true
   }
   recordConflict('Launch schedule',[launch,...late],['Website'],'Required content arrives after launch.')
   ask('Launch schedule','Required content arrives after launch. Can the content arrive earlier, or should launch move?',12,'The stated launch is earlier than the delivery of required content.')
  }
 }
 // Reconcile explicit final deadlines, not distinct launch or review milestones.
 const deadlines=facts.filter(f=>f.id==='Timing'&&f.kind==='Constraint'&&/\b(?:final deadline|deadline|final delivery|deliver by|due by|due)\b/i.test(f.quote)&&!/\b(?:phase|draft|review|milestone|deposit|payment|invoice|or|between|before|after)\b/i.test(f.quote))
 const deadlineKey=f=>{
  const iso=f.quote.match(/\b([1-9]\d{3})-(\d{2})-(\d{2})\b/)?.[0]
  if(iso){const d=launchDateKey('Launch date is '+iso);return d?d.year+'-'+launchMonths[d.month-1]+'-'+d.day:null}
  const numeric=f.quote.match(/\b\d{1,2}[/.–-]\d{1,2}[/.–-]\d{4}\b/)?.[0]
  if(numeric){
   const d=numericCalendarKey(numeric)
   return d?d.year+'-'+launchMonths[d.month-1]+'-'+d.day:null
  }
  const token=f.quote.match(calendar)?.[0]
  if(!token||dateIsUncertain(token))return null
  const [day,year]=token.match(/\d+/g).map(Number)
  if(!year)return null
  const month=token.match(new RegExp(MONTH,'i'))?.[0].slice(0,3).toLowerCase()
  return year+'-'+month+'-'+day
 }
 const dated=deadlines.filter(f=>deadlineKey(f))
 if(new Set(dated.map(deadlineKey)).size>1){
  dated.forEach(f=>{f.kind='Unclear';f.conflict=true})
  ask('Timing','The stated delivery deadlines differ. Which final date applies?',10,'Multiple explicit delivery dates need reconciliation.')
 }
 // Match conflicting technology constraints by named technology, not category.
 const technologyPattern=/\b(?:wordpress|shopify|webflow|react|figma|android|ios|python|excel|next\.js|elementor|flutter|vue\.?js|wix|squarespace)\b/gi
 const technologyNames=f=>[...f.quote.matchAll(technologyPattern)].map(m=>m[0].toLowerCase().replace(/\./g,''))
 const technologyFacts=facts.filter(f=>f.id==='Technology')
 const conflicts=[]
 for(const name of new Set(technologyFacts.flatMap(technologyNames))){
  const group=technologyFacts.filter(f=>technologyNames(f).includes(name))
  const positive=group.filter(f=>f.kind==='Constraint'),negative=group.filter(f=>f.kind==='Excluded')
  const affected=group.filter(f=>(f.kind==='Constraint'?negative:f.kind==='Excluded'?positive:[]).some(g=>!explicitScope('Technology',f.quote)||!explicitScope('Technology',g.quote)||explicitScope('Technology',f.quote)===explicitScope('Technology',g.quote)))
  if(affected.length)conflicts.push({name,group:affected})
 }
 if(conflicts.length){
  for(const {group} of conflicts)group.forEach(f=>{f.kind='Unclear';f.conflict=true})
  ask('Technology','The request both specifies and excludes '+conflicts.map(c=>c.name).join(', ')+'. Which technology is permitted?',10,'The same named technology has incompatible constraints.')
 }
 const counts={one:1,single:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10}
 const numberOfPages=f=>{const n=f.quote.match(pageCount)?.[0].split(/[ -]/)[0].toLowerCase();return counts[n]||Number(n)}
 const compoundPageLimit=/\b(?:at least|at most|maximum|minimum|max|min|up to|no more than|no fewer than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\b/i
 const localPageLimit=(c,f)=>{
  const offset=f.at-c.at
  if(offset<0||!pageCount.test(f.quote))return null
  const prefix=c.quote.slice(0,offset)
  const m=/\b(exactly|at least|minimum(?: of)?|min(?: of)?|no fewer than|at most|maximum(?: of)?|max(?: of)?|up to|no more than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\s*$/i.exec(prefix)
  if(!m||/\b(?:not|never)\s*$/i.test(prefix.slice(0,m.index)))return null
  const token=m[1].toLowerCase()
  return {op:token==='exactly'?'exact':/^(?:at least|min|no fewer than|more than)/.test(token)?'at least':'at most',delta:token==='more than'?1:/^(?:less|fewer) than$/.test(token)?-1:0,start:m.index}
 }
 for(const scope of new Set(pageFacts.map(f=>f.scope))){
  const group=pageFacts.filter(f=>f.scope===scope), bounds=[]
  if(group.some(f=>releaseCount.test(f.quote)))continue
  for(const f of group){
   const n=numberOfPages(f),c=clauseOf(f)
   // For coordinated page limits, associate each operator with the immediately
   // following quantity instead of applying the first clause-wide operator to all.
   const siblings=group.filter(g=>{const other=clauseOf(g);return other.at===c.at})
   const multiple=siblings.length>1&&compoundPageLimit.test(c.quote)
   const local=multiple?localPageLimit(c,f):null
   if(multiple&&!siblings.every(g=>localPageLimit(c,g)||g.quantity)){
    f.kind='Unclear'
    ask('Pages','Which page-count limits apply to each deliverable?',10,'A compound page-count clause has an unresolved operator.')
    continue
   }
   const upper=/\b(?:at most|maximum|max(?:imum)? of|up to|no more than|must not exceed|(?:do not|must not|never) (?:include|build|deliver|exceed|have)(?: more than)?)\b/i.test(c.quote)&&(/\b(?:at most|maximum|max(?:imum)? of|up to|no more than|must not exceed|more than|exceed)\b/i.test(c.quote))
   const lower=/\b(?:at least|minimum|min(?:imum)? of|no fewer than|(?:do not|must not|never) (?:include|build|deliver|have) (?:less|fewer) than)\b/i.test(c.quote)
   const op=local?local.op:upper?'at most':lower?'at least':'exact'
   if(!Number.isFinite(n)||f.kind==='Excluded'&&op==='exact'||/\b(?:maybe|around|about|roughly|approx(?:imately)?|if|unless|either|or|optional)\b/i.test(c.quote))continue
   const boundValue=n+(local?.delta||0)
   f.quantity={value:boundValue,operator:op}
   if(op!=='exact'){f.kind='Constraint';if(local){const end=f.at-c.at+f.quote.length;f.at=c.at+local.start;f.quote=c.quote.slice(local.start,end)}else promoteQuote(f)}
   bounds.push({f,n:boundValue,op})
  }
  // Different named deliverables never share a constraint. If the request
  // contains multiple deliverables and no explicit scope, ask which one.
  if(!scope&&possiblePageScopes.length>1&&group.length){
   group.forEach(f=>{f.kind='Unclear'})
   ask('Pages','Which deliverable do the unassigned page counts apply to?',10,'Multiple deliverables make an unnamed quantity ambiguous.')
   continue
  }
  const affected=incompatibleBounds(bounds).map(x=>x.f)
  if(affected.length){
   recordConflict('Page counts',affected,scope?[scope]:[],'The explicit page-count constraints cannot both hold.')
   affected.forEach(f=>{f.kind='Unclear';f.conflict=true;promoteQuote(f)})
   ask('Pages','The request conflicts on pages'+(scope?' for '+scope.toLowerCase():'')+'. Which count applies?',11,'The same deliverable has incompatible page-count limits.')
  }
 }
 // Count only explicitly requested names on the same site. A limit is
 // not a target and a brochure's size cannot fill a website decision.
 const siteLists=facts.filter(f=>f.id==='Page details'&&f.kind==='Constraint'&&
  (pageScope(f.quote)==='Website'||!pageScope(f.quote)&&possiblePageScopes.length===1&&possiblePageScopes[0]==='Website')&&
  !/\b(?:possibly|maybe|might|optional|example|consider|or|could|if|unless|such as|suggested|instead|choose)\b/i.test(f.quote))
 const namesOnSite=new Set(siteLists.flatMap(f=>f.quote.match(pageName)||[]).map(n=>n.toLowerCase().replace(/ us$/,'')))
 const siteBounds=pageFacts.filter(f=>f.scope==='Website'&&f.kind==='Constraint'&&f.quantity)
 const exceeded=siteBounds.filter(f=>f.quantity.operator!=='at least'&&f.quantity.value<namesOnSite.size)
 if(exceeded.length&&!questions.has('Pages')){
  const group=[...exceeded,...siteLists]
  recordConflict('Page counts',group,['Website'],'More separate pages are named than the website scope allows.')
  group.forEach(f=>{f.kind='Unclear';f.conflict=true;promoteQuote(f)})
  ask('Pages','The list names '+namesOnSite.size+' pages. Which pages should be combined or removed, or should the agreed count change?',11,'The named website pages exceed the permitted count.')
 }
 // Explicit role and format overlap. Unknown roles are not assumed disjoint.
 const formatOf=f=>clauseOf(f).quote.match(/\b(PDF|CSV|Excel|XLSX)\b/i)?.[1].toLowerCase().replace(/^xlsx$/,'excel')
 const roleOf=f=>scopedExportRole(clauseOf(f).quote,f.kind)||explicitScope('Export',clauseOf(f).quote)||explicitExportAllow(clauseOf(f).quote)?.role||''
 const pairOverlaps=(a,b)=>{
  const ar=roleOf(a),br=roleOf(b),af=formatOf(a),bf=formatOf(b)
  // Only compare these role names as explicit scopes, not a hierarchy.
  return !(ar&&br&&ar!==br||af&&bf&&af!==bf)
 }
 
 for(const key of new Set(facts.map(findingKey))){
  const group=facts.filter(f=>findingKey(f)===key),{id,field}=group[0]
  if(id==='Pages'&&group.some(f=>releaseCount.test(f.quote))){
   group.forEach(f=>{f.kind='Unclear'})
   ask(key,'How many pages are in the first delivery, and which pages are deferred?',10,'The total scope and the initial release may be different.')
   continue
  }
  if(id==='Export'){
   const allows=group.filter(f=>f.kind==='Required'),denies=group.filter(f=>f.kind==='Excluded')
   if(allows.length&&denies.length){
    for(const f of denies)if(allows.every(g=>!pairOverlaps(g,f)))f.kind='Constraint'
   }
  }
  if(id==='Login'){
   const allows=group.filter(f=>f.kind==='Required')
   for(const f of group.filter(f=>f.kind==='Excluded'&&loginAudience(f.quote))){
    const denied=loginAudience(f.quote)
    if(allows.every(g=>{
     const clause=clauseOf(g).quote,actor=loginAudience(clause)
     return actor?actor!==denied:/^(?:please\s+)?(?:add|build|create|implement|include|enable)\s+(?:an?\s+|the\s+)?login$/i.test(clause)
    }))f.kind='Constraint'
   }
  }
  if(['Outbound email','Login','Notifications'].includes(id)){
   const allows=group.filter(f=>f.kind==='Required'),denies=group.filter(f=>f.kind==='Excluded')
   if(allows.length&&denies.length&&allows.every(f=>explicitScope(id,f.quote))&&denies.every(f=>explicitScope(id,f.quote))&&denies.every(f=>allows.every(g=>explicitScope(id,f.quote)!==explicitScope(id,g.quote)&&(id!=='Notifications'||explicitScope(id,f.quote).startsWith('channel:')===explicitScope(id,g.quote).startsWith('channel:')))))denies.forEach(f=>{f.kind='Constraint'})
  }
  if(group.some(f=>f.kind==='Excluded')&&group.some(f=>f.kind==='Required')){
   recordConflict(field?id+' · '+field:id,group,field?[]:[id],'The same requirement has incompatible affirmative and negative evidence.')
   group.forEach(f=>{f.kind='Unclear';f.conflict=true})
   if(id==='Outbound email'&&reminderOnlyEmailConflict)continue
   ask(key,'The request conflicts on '+(field||id.toLowerCase())+'. '+(id==='Data storage'?'Should these names be stored?':field?'Which fields should be collected?':'Which version applies?'),10,'The original wording supports incompatible interpretations.')
  }
 }
 // Exclusive grants can overlap in membership; ask rather than invent a role hierarchy.
 const exportGrants=facts.filter(f=>f.id==='Export'&&f.kind==='Required').map(f=>({f,grant:explicitExportAllow(f.quote)})).filter(x=>x.grant)
 const related=new Set()
 for(const a of exportGrants.filter(x=>x.grant.only))for(const b of exportGrants){
  if(a.grant.role!==b.grant.role&&a.grant.format===b.grant.format){related.add(a.f);related.add(b.f)}
 }
 if(related.size){
  for(const f of related)f.kind='Unclear'
  ask('Export','A format is restricted to one role but another role is also allowed. Is that role included in the restricted role, an exception, or excluded?',11,'Role membership is unspecified; the overlapping export permissions require confirmation.')
 }
 // Evidence-backed cross-clause dependency graph. A separately requested task
 // cannot remain confirmed when another clause explicitly gates that same task.
 const dependencyFacts=[]
 for(const c of decisions.filter(c=>c.externalGate)){
  const {task,prerequisite}=c.externalGate
  // Only an exact affirmative status for the same prerequisite clears it;
  // a review that merely finished, or a different review, is insufficient.
  const related=allClauses.filter(x=>new RegExp('^(?:the )?'+prerequisite+'\\s+','i').test(x.quote))
  const ready=related.some(x=>source[x.at+x.quote.length]!=='?'&&new RegExp('^(?:the )?'+prerequisite+' '+(prerequisite==='identity provider'?'(?:is ready|is available)':'(?:has passed|is approved|has been approved)')+'$','i').test(x.quote))
  const unsettled=related.some(x=>/\b(?:not|never|pending|failed|revoked|incomplete|unavailable|unknown|maybe)\b/i.test(x.quote))
  if(ready&&!unsettled)continue
  const affected=facts.filter(f=>f.id===task&&f.kind==='Required')
  for(const f of affected){f.kind='Unclear';f.dependency=true}
  if(!facts.some(f=>f.id===task&&f.kind==='Unclear')){
   add(task,'Unclear',c.s,c.at)
   const f=facts.find(f=>f.id===task&&f.at===c.at&&f.quote===c.s)
   if(f)f.dependency=true
  }
  gatedTasks.add(task)
  dependencyFacts.push({task,prerequisite:c.s,at:c.at})
  ask(task,'Has the '+prerequisite+' been confirmed, and can '+task.toLowerCase()+' proceed?',10,'An explicit external prerequisite is not confirmed.')
 }
 const dependencyPattern=/^(?:please\s+)?(.+?)\s+(?:(?:only )?after|not until|subject to|conditional on|depends on|requires?|needs?)\s+(.+)$/i
 for(const c of decisions){
  const m=dependencyPattern.exec(c.words)
  if(!m||!/(?:approval|approves?|sign[ -]?off|confirmation|confirms?|permission|consent)/i.test(m[2]))continue
  // A named product's release is not its development. Preserve the approval
  // constraint for the scoped release pass rather than blocking the build.
  if(/^(?:the\s+)?(?:website|site|app|mobile app)\s+(?:must|shall|can)\s+(?:go[ -]live|launch|be released)$/i.test(m[1])&&/^\s*(?:the\s+)?approval of\s+(?:(?:the|required|final)\s+){0,3}(?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?)$/i.test(m[2]))continue
  for(const [id,re] of terms){
   if(constraintIds.has(id)||!re.test(m[1]))continue
   const affected=facts.filter(f=>f.id===id&&f.kind==='Required')
   if(!affected.length)continue
   affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
   const dep=facts.find(f=>f.id==='Approval dependency'&&f.quote===c.s)
   if(dep&&!dependencyFacts.some(d=>d.task===id&&d.prerequisite===dep.quote))dependencyFacts.push({task:id,prerequisite:dep.quote,at:dep.at})
   ask(id,'Who must approve '+id.toLowerCase()+' before work starts, and where should that approval be recorded?',10,'A separate clause makes this task conditional on approval.')
  }
 }
 // Task-specific questions replace the generic approval question only when
 // every approval clause is accounted for; unassigned gates still need a question.
 const linkedApprovalOffsets=new Set(dependencyFacts.map(d=>d.at))
 const approvalClauses=facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
 if(approvalClauses.length&&approvalClauses.every(f=>linkedApprovalOffsets.has(f.at)))questions.delete('Approval dependency')
 // A matching standalone, undecided feature contradicts a separate explicit
 // commitment. Validate the exact category name; no co-occurrence inference.
 const unsettledTarget=f=>{
  const m=/^(?:(?:the|a|an)\s+)?(.{1,72}?)\s+(?:(?:is|are|will be)\s+(?:a possibility|under consideration|tentative)|remains\s+under consideration)$/i.exec(f.quote)
  if(!m)return ''
  return terms.some(([id,re])=>id===f.id&&!constraintIds.has(id)&&new RegExp('^(?:'+re.source+')$','i').test(m[1]))?m[1]:''
 }
 // Explicit uncertainty about the exact same standalone feature can
 // invalidate a previously requested task, in either clause order.
 for(const f of facts.filter(f=>f.kind==='Unclear'&&!f.conflict&&!f.field&&(/^(?:maybe|possibly|perhaps)\s+(?:add|include|enable|implement|build)\s+/i.test(f.quote)||/^(?:the )?[^,.!?]{1,70}\s+(?:is|are|will be)\s+optional$/i.test(f.quote)||optionalFeatureList(f.quote).has(f.id)||unsettledTarget(f)))){
  const unsettled=unsettledTarget(f)
  const target=unsettled||optionalFeatureList(f.quote).get(f.id)||f.quote.replace(/^(?:maybe|possibly|perhaps)\s+(?:add|include|enable|implement|build)\s+(?:an? |the )?/i,'').replace(/^(?:the )?([^,.!?]{1,70})\s+(?:is|are|will be)\s+optional$/i,'$1')
  const earlier=facts.filter(g=>g.kind==='Required'&&g.id===f.id&&!g.field&&g.quote.toLowerCase()===target.toLowerCase())
  if(!earlier.length)continue
  recordConflict(unsettled?'Unsettled or required':'Optional or required',[...earlier,f],[f.id],unsettled?'The same feature is both requested and still undecided.':'The same feature is both requested and marked optional.')
  for(const item of [...earlier,f]){item.kind='Unclear';item.conflict=true;promoteQuote(item)}
  ask(f.id,'Is '+target+' required for this release or still '+(unsettled?'undecided':'optional')+'?',11,'The same work is requested with different commitments.')
 }
 holdConflictTasks()
 const choices=[...new Set(facts.filter(f=>f.kind==='Required').map(findingKey))]
 for(const f of facts)if(f.kind==='Required'&&held.has(findingKey(f))){f.held=true;f.kind='Unclear'}
 // Propagate explicit, unambiguous task-to-task gates to a fixed point.
 // Do not infer links from co-occurrence or ambiguous category matches.
 const explicitExisting=new Set(facts.filter(f=>f.id==='Existing work').flatMap(f=>taskIds(f.quote)))
 for(const c of decisions.filter(c=>c.gate)){
  const {task,requires}=c.gate
  if(!facts.some(f=>f.id===task)){
   add(task,'Required',c.s,c.at)
   // The left-hand task is the explicitly gated deliverable. The right-hand
   // prerequisite still needs independent evidence; propagation holds the left. 
  }
  if(!facts.some(f=>f.id===requires)&&!explicitExisting.has(requires)){
   add(requires,'Unclear',c.s,c.at)
   const f=facts.find(f=>f.id===requires&&f.at===c.at&&f.quote===c.s)
   if(f)f.dependency=true
   ask(requires,'Is '+requires.toLowerCase()+' already available, or should it be explicitly included?',10,'A prerequisite mention alone does not authorize new scope.')
  }
 }
 const byTask=new Map()
 for(const f of facts){if(!byTask.has(f.id))byTask.set(f.id,[]);byTask.get(f.id).push(f)}
 const taskEdges=[],edgeKeys=new Set(),edgeEvidence=new Map(),inference=[]
 for(const c of decisions.filter(c=>c.gate)){
  const {task,requires}=c.gate,key=task+'\u0000'+requires
  if(!edgeKeys.has(key)){edgeKeys.add(key);taskEdges.push({task,requires});edgeEvidence.set(key,{at:c.at,quote:c.s})}
 }
 // Index facts and reverse edges once; each blocked category is visited once.
 const dependents=new Map()
 for(const edge of taskEdges){if(!dependents.has(edge.requires))dependents.set(edge.requires,new Set());dependents.get(edge.requires).add(edge.task)}
 // Tarjan strongly connected components: O(V+E) over the bounded task graph.
 const indices=new Map(),low=new Map(),stack=[],onStack=new Set(),cycleNodes=new Set()
 let index=0
 function visit(node){
  indices.set(node,index);low.set(node,index++);stack.push(node);onStack.add(node)
  for(const next of dependents.get(node)||[]){
   if(!indices.has(next)){visit(next);low.set(node,Math.min(low.get(node),low.get(next)))}
   else if(onStack.has(next))low.set(node,Math.min(low.get(node),indices.get(next)))
  }
  if(low.get(node)!==indices.get(node))return
  const component=[]
  let member
  do{member=stack.pop();onStack.delete(member);component.push(member)}while(member!==node)
  if(component.length>1)for(const id of component)cycleNodes.add(id)
 }
 for(const node of dependents.keys())if(!indices.has(node))visit(node)
 for(const start of cycleNodes){
  const affected=(byTask.get(start)||[]).filter(f=>f.kind==='Required')
  if(!affected.length)continue
  affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
  ask(start,'Which prerequisite should be resolved first to break the circular dependency involving '+start.toLowerCase()+'?',10,'Explicit task dependencies form a cycle; execution order needs confirmation.')
 }
 const blocked=new Set(),queue=[],causes=new Map()
 for(const [id,group] of byTask)if(group.some(f=>f.kind==='Unclear'||f.kind==='Excluded')||!group.some(f=>f.kind==='Required')&&!explicitExisting.has(id)){blocked.add(id);queue.push(id)}
 // An explicitly existing prerequisite is available unless it is also
 // excluded, held or contradicted by separate evidence.
 for(const id of gatedTasks)if(!blocked.has(id)){blocked.add(id);queue.push(id)}
 for(let cursor=0;cursor<queue.length;cursor++){
  const prerequisite=queue[cursor]
  for(const task of dependents.get(prerequisite)||[]){
   const affected=(byTask.get(task)||[]).filter(f=>f.kind==='Required')
   const edge=edgeEvidence.get(task+'\u0000'+prerequisite)
   if(edge&&!dependencyFacts.some(d=>d.task===task&&d.at===edge.at))dependencyFacts.push({task,prerequisite:edge.quote,at:edge.at})
   affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
   causes.set(task,prerequisite)
   const path=[task,prerequisite],evidence=[edgeEvidence.get(task+'\u0000'+prerequisite)]
   while(causes.has(path[path.length-1])&&!path.includes(causes.get(path[path.length-1]))){
    const from=path[path.length-1],to=causes.get(from)
    path.push(to);evidence.push(edgeEvidence.get(from+'\u0000'+to))
   }
   inference.push({rule:'blocked prerequisite',task,path,evidence:evidence.filter(Boolean)})
   if(!cycleNodes.has(task)&&(!questions.has(task)||questions.get(task).w<10)){
    const excluded=byTask.get(prerequisite)?.some(f=>f.kind==='Excluded')
    const prompt=excluded?'Can existing '+prerequisite.toLowerCase()+' support '+task.toLowerCase()+' without adding excluded work, or should the dependency change?':'Can '+task.toLowerCase()+' proceed before '+prerequisite.toLowerCase()+' is resolved?'
    ask(task,prompt,10,'An explicit task dependency has an unresolved prerequisite.')
   }
   if(!blocked.has(task)){blocked.add(task);queue.push(task)}
  }
 }
 // Explain downstream impact using only explicitly stated dependency edges.
 const impact=[]
 for(const prerequisite of [...dependents.keys()].sort()){
  const visited=new Set([prerequisite]),pending=[{id:prerequisite,path:[prerequisite]}],affected=[]
  for(let cursor=0;cursor<pending.length;cursor++){
   const current=pending[cursor]
   for(const next of [...(dependents.get(current.id)||[])].sort()){
    if(visited.has(next))continue
    visited.add(next)
    const path=[...current.path,next]
    pending.push({id:next,path})
    const evidence=path.slice(1).map((task,i)=>edgeEvidence.get(task+'\u0000'+path[i]))
    affected.push({task:next,path,evidence})
   }
  }
  if(affected.length)impact.push({prerequisite,affected})
 }
 const tasks=[...new Set(facts.filter(f=>f.kind==='Required').map(f=>f.id))]
 const seenUnclear=new Set()
 for(const f of facts.filter(f=>f.kind==='Unclear')){
  const key=findingKey(f)
  const questionKey=f.id==='Quality'?key+' · '+f.quote.toLowerCase():f.id==='Review wording'?key+' · '+f.at:key
  if(questions.has(questionKey)||f.id==='Outbound email'&&f.conflict&&reminderOnlyEmailConflict||f.id==='Timing'||seenUnclear.has(f.quote)&&!f.held)continue
  seenUnclear.add(f.quote)
  if(f.held)ask(key,f.field&&f.id==='Contact fields'?'Should the form collect the '+f.field+'?':'Should “'+f.quote.slice(0,90)+'” be part of this release?',9,'You marked this item for confirmation.')
  else if(/^if (?:the )?.{1,40} approv(?:es?|ed)\b/i.test(f.quote))ask(key,'Who must approve “'+f.quote.slice(0,90)+'”, and where will that decision be recorded?',10,'This feature cannot be committed until approval is confirmed.')
  else if(/\bonce\s+/i.test(f.quote)&&onceApprovalSuffix.test(f.quote.slice(f.quote.search(/\bonce\s+/i)-1)))ask(key,'Has the required approval been granted for '+f.id.toLowerCase()+', or should this remain outside confirmed scope?',10,'The client made this feature conditional on an approval.')
  else if(restricted.test(f.quote))ask(key,'What is the exact scope or exception for “'+f.quote.slice(0,100)+'”?',9,'A restriction or release condition needs confirmation before work is committed.')
  else if(f.id==='Quality')ask(questionKey,'Can you share a reference or a measurable standard for “'+f.quote+'”?',5,'A subjective description is hard to test at delivery.')
  else if(f.id==='Check input')ask(key,'Which project requirements should we use for this request?',4,'The message contains instructions that need a human check.')
  else if(/\b(?:pending|subject to|awaiting)\s+(?:(?:client|budget|management|legal|security|stakeholder|final|written)\s+){0,3}(?:approval|sign[ -]?off|confirmation)\b/i.test(f.quote))ask(key,'Who must approve “'+f.quote.slice(0,90)+'”, and when is the decision due?',9,'This feature cannot be committed until its approval prerequisite is resolved.')
  else if(f.id==='Blog')ask(key,'Should the blog be included in this release or deferred?',7,'Publishing decisions depend on this choice.')
  else if(f.id==='Form destination'&&revokedRoute)continue
  else if(f.id==='Reminders'&&conflictChannel)continue
  else ask(questionKey,'Could you clarify “'+f.quote.slice(0,100)+'”'+(f.quote.length>100?' (excerpt)':'')+'?',6,'This wording cannot be treated as an agreed requirement.')
 }
 const scope=facts.filter(f=>f.kind==='Required'||f.kind==='Constraint').map(f=>f.quote).join(' ')
 if(!tasks.length&&!held.size&&!conflictChannel&&!gatedTasks.size&&!taskEdges.length)missing('Deliverable','What should be delivered, and who will use it?',9,'The request has no clear builder task yet.')
 if(explicitReportDelivery&&!present('Report recipient','Constraint'))missing('Report recipient','Who should receive the recurring report?',8,'A repeating delivery needs a confirmed recipient.')
 if((!explicitReportDelivery||tasks.some(id=>id!=='Report'))&&!facts.some(f=>['Timing','Launch date'].includes(f.id)&&f.kind!=='Excluded'))missing('Deadline',explicitReportDelivery?'What is the target project delivery date (separate from the report schedule)?':'What is the target delivery date?',6,'The delivery date affects the work schedule.')
 else if(present('Timing','Unclear')&&!questions.has('Timing'))ask('Timing','What exact delivery date should we plan for?',8,'The timing needs a calendar date or clarification.')
 const pages=siteBounds.find(f=>f.quantity.operator==='exact')
 // Page count and visitor actions are independent decisions. Exclusions are not features.
 if(active('Website')&&tasks.every(t=>['Website','Design','Report','Documentation'].includes(t))&&!present('Visitor goal','Constraint')){
  missing('Visitor actions','What should visitors be able to do on the site?',7,'The client has named a site without specifying a visitor task.')
 }
 const distinctPages=namesOnSite.size
 const singlePageSite=facts.some(f=>f.id==='Website'&&f.kind==='Required'&&/\b(?:landing page|home ?page)\b/i.test(clauseOf(f).quote))||pages?.quantity.value===1
 if(active('Website')&&(!distinctPages||pages&&distinctPages<pages.quantity.value)&&!singlePageSite&&!questions.has('Pages')){
  const optional=present('Blog','Unclear')&&!present('Blog','Required')&&!facts.some(f=>f.id==='Blog'&&(f.conflict||f.held))
  const count=pages?.quantity.value,remaining=count-distinctPages
  const prompt=count&&distinctPages?'Which '+remaining+' additional page'+(remaining===1?'':'s')+' should complete the '+count+'-page site':count?'Which '+count+' pages should the site include':optional?'Which pages should the website include':'How many pages do you need, and what should each cover'
  if(optional)questions.delete('Blog')
  missing('Page names',prompt+(optional?', and '+(count?'would the optional blog be one of them':'is the blog part of this release'):'')+'?',7,'The page list determines what the builder needs to deliver.')
 }
 if(active('File upload')&&!confirmed(/\b(?:max(?:imum)?|up to|limit(?:ed)? to)\s*\d+\s*(?:MB|GB|KB)\b/i))missing('Upload rules','What file types and size limits should uploads support?',6,'Upload validation depends on accepted file formats and size.')
 if(active('Password reset')&&!confirmed(/\b(?:reset link|reset code|OTP|one-time code)\b/i))missing('Reset method','How should a user verify ownership before resetting a password?',6,'Recovery requires an agreed verification method.')
 if(active('Cancellation')&&!confirmed(/\b(?:cancel|cancellation)\b.*\b(?:before|hours?|days?|refund)\b/i))missing('Cancellation rules','When may a user cancel and are there any restrictions?',6,'Cancellation rules determine when an action is permitted.')
 if(active('Contact form')){
  const fields=active('Contact fields'),hasRoute=present('Form destination','Constraint')
  if(!hasRoute)missing('Form routing',fields?'Where should form submissions go?':'Which fields should the form collect, and where should submissions go?',7,'The form needs a destination for each submission.')
  if(!fields){
   if(hasRoute)missing('Form fields','Which fields should the form collect?',6,'Required fields affect what data the form collects.')
   else gaps.push('Form fields')
  }
 }
 if(active('Payments')){
  const method=/\b(?:Stripe|PayPal|UPI|Razorpay)\b/i.test(scope)
  const confirmation=confirmed(/\b(?:payment|checkout)\s+confirm|confirmation goes|payment receipt/i)
  if(!method||!confirmation)missing('Payment flow',method?'How should payment confirmation be delivered?':confirmation?'Which payment method should customers use?':'How should payments be collected and confirmed?',6,'The provider and confirmation path affect checkout.')
 }
 if(active('Booking')){
  const times=present('Availability','Constraint'),person=present('Booking approval','Constraint')
  if(!times||!person)missing('Booking flow',times?'Who confirms a booking?':person?'Which time slots should be available?':'Which time slots are available, and who confirms a booking?',7,'A reservation needs an available slot and an approval rule.')
 }
 if(active('Reminders')&&!gaps.includes('Reminder channel')&&!facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&explicitReminderChannel.test(f.quote)))missing('Reminder channel','Which channel is allowed for reminders?',10,'A contact field does not give permission to send messages.')
 if(active('Dashboard')){
  const metric=decisions.some(c=>c.eligible&&/\b(?:dashboard|show|display|track|report|metrics?)\b/i.test(c.words)&&metrics.test(c.words)),data=present('Data source','Constraint')
  if(!metric||!data)missing('Dashboard data',metric?'Which data sources should the dashboard use?':data?'Which metrics should the dashboard display?':'Which metrics and data sources should the dashboard use?',7,'Metrics and source data define what can be shown.')
 }
 if(active('Login')&&!present('Access rules','Constraint'))missing('Access','Who can sign in and what can each role access?',5,'Access affects both workflows and permissions.')
 if(active('Blog')&&!confirmed(/\b(?:team|staff|admins?|editors?|we) (?:can |will )?publish\b/i))missing('Publishing','Who should be able to publish blog posts?',4,'Publishing permissions determine the editing workflow.')
 if(active('Data migration')&&!confirmed(/\bfrom .{1,50} to .+/i))missing('Migration','Which source and destination systems are involved, and what must be transferred?',7,'Migration depends on source and destination formats.')
 if(active('Data pipeline')&&!confirmed(/\bfrom .{1,50} (?:to|into) .+/i))missing('Pipeline','Which inputs, outputs and refresh schedule should the pipeline support?',7,'Data sources, destination and frequency shape the pipeline.')
 const hasReport=active('Report')
 const otherDesign=active('Design')
 // Scope each source independently. A dashboard's source is not evidence about a report.
 const competingSource=tasks.some(id=>['Dashboard','Data pipeline','Data migration'].includes(id))
 const reportSource=facts.some(f=>f.id==='Data source'&&f.kind==='Constraint'&&(
  /\breports?\b/i.test(f.quote)||(!competingSource&&!facts.some(other=>
   other.kind==='Required'&&['Website','App','Store'].includes(other.id)&&
   other.at>=f.at&&other.at<f.at+f.quote.length
  ))
 ))
 if(hasReport&&!reportSource)
  missing('Report data source','Which data source should the report use?',7,'Confirm the source data before building the report.')
 const contentApp=facts.some(f=>f.id==='App'&&f.kind==='Required'&&!/^(?:REST )?APIs?$/i.test(f.quote))
 if((otherDesign||contentApp||['Website','Store','Blog','Menu','Gallery'].some(active))&&!facts.some(f=>f.kind==='Owner'&&/\b(?:copy|text|content)\b/i.test(f.quote))){
  const partial=facts.some(f=>f.kind==='Owner'&&/\b(?:logos?|photos?|images?|assets?|graphics?|videos?)\b/i.test(f.quote))
  missing('Content owner',partial?'Who supplies the remaining content and assets?':'Who will provide the text, images and other content?',5,'Unassigned content can hold up delivery.')
 }
 if(tasks.length&&!present('Acceptance','Constraint'))missing('Acceptance','What must pass before you approve delivery?',5,'A shared definition of done avoids an open-ended handoff.')
 // Fail closed if a future extractor produces evidence that is not in the source.
 if(facts.some(f=>!Number.isInteger(f.at)||f.at<0||!f.quote||source.slice(f.at,f.at+f.quote.length)!==f.quote)){
  return {limited:true,facts:[],gaps:['Verify source evidence'],tasks:[],questions:[],choices:[]}
 }
 for(const key of new Set(facts.filter(f=>f.conflict).map(findingKey))){
  const group=facts.filter(f=>findingKey(f)===key&&f.conflict)
  const evidence=[...new Map(group.map(f=>{const c=clauseOf(f);return [c.at,{at:c.at,quote:c.quote}]})).values()]
  if(evidence.length<2||conflictPairs.some(c=>evidence.every(e=>c.evidence.some(x=>x.at===e.at&&x.quote===e.quote))))continue
  conflictPairs.push({type:key,evidence,affected:group.some(f=>!f.field)&&gatedTasks.has(group[0].id)?[group[0].id]:[],reason:'The extracted constraints need reconciliation.'})
 }
 const requestAction=facts.filter(f=>f.id==='Website'&&f.kind==='Required').map(f=>source.slice(Math.max(0,f.at-80),f.at+f.quote.length).split(/[.?!;\n]/).pop()).join('\n').match(/\b(redesign|revamp|rebuild)\s+(?:(?:a|an|the|my|our|existing|current|wordpress)\s+){0,4}(?:website|site)\b/i)?.[1]
 return {facts,gaps,tasks,choices,conflicts:conflictPairs,semanticGraph:semanticGraph(facts),inference,dependencies:dependencyFacts,graph:{edges:taskEdges,impact,cycleNodes:[...cycleNodes].sort(),blockedTasks:[...new Set([...taskEdges.map(e=>e.task),...taskEdges.map(e=>e.requires).filter(id=>byTask.get(id)?.some(f=>f.kind==='Unclear')),...gatedTasks])].filter(id=>blocked.has(id)).sort()},requestAction:requestAction?requestAction[0].toUpperCase()+requestAction.slice(1).toLowerCase():'',questions:[...new Map([...questions.values()].map(x=>[x.q,x])).values()].map(q=>({...q,downstreamImpact:impact.find(entry=>entry.prerequisite===q.id)?.affected.length||0})).sort((a,b)=>b.w-a.w||b.downstreamImpact-a.downstreamImpact)}
}
if(typeof module!=='undefined')module.exports=review
,'i').test(part.trim()))
  const gate=gatePattern.exec(words)||(shortTask?shortAfter:null)||(simpleGate&&source[at+s.length]!=='?'&&exactOperand(simpleGate[1])&&exactOperand(simpleGate[2])?simpleGate:null)
  // Explicit external prerequisites are not builder tasks. Recognize narrow
  // review/availability gates without inventing a prerequisite feature.
  const external=gate&&/^(?:the\s+)?((?:security|legal|privacy|compliance|client|stakeholder|design|technical) review|identity provider)(?: being ready)?$/i.exec(gate[2])
  if(external&&source[at+s.length]!=='?'&&!/\b(?:not|never|without|unless|maybe|optional|or)\b/i.test(words)){
   const left=dependencyIds(gate[1])
   if(left.length===1&&gate[1].length<=60){
    entry.externalGate={task:left[0],prerequisite:external[1].toLowerCase()}
    entry.eligible=false
    add('Task dependency','Constraint',s,at)
    if(/^(?:add|build|implement|create|include|support|set up|enable)\b/i.test(gate[1]))add(left[0],'Required',s,at)
    continue
   }
  }
  if(gate&&!/\b(?:not|never|without|unless|maybe|optional|or)\b/i.test(words)){
   const left=dependencyIds(gate[1]),right=dependencyIds(gate[2])
   if(left.length===1&&right.length===1&&left[0]!==right[0]){
    entry.gate={task:left[0],requires:right[0]}
    add('Task dependency','Constraint',s,at)
    // The gate does not commission its prerequisite. An explicit command on
    // the left may commission that task; ordinary mentions never do.
    if(/^(?:add|build|implement|create|include|support|set up|enable)\b/i.test(gate[1]))add(left[0],'Required',s,at)
    continue
   }
  }
  const bareUploadCommand=/^(?:please\s+)?(?:(no|without|(?:do not|don['’]t|never|must not)\s+(?:add|include|enable|support|implement|allow))|(?:add|include|enable|support|implement|allow))\s+(?:the\s+)?uploads$/i.exec(words)
  if(bareUploadCommand){
   add('File upload',source[at+s.length]==='?'?'Unclear':bareUploadCommand[1]?'Excluded':'Required',s,at)
   continue
  }
  const context=(id)=>add(id,eligible?'Constraint':role==='Required'?'Unclear':role,s,at)
  if(owner)add('Responsibility',role==='Required'?'Owner':'Unclear',s,at)
  if(retention)context('Retention')
  if(/\b(?:audit logs?|audit trails?)\b/i.test(words)&&/\b(?:export|maintain|keep|record|retain|enable|track)\b/i.test(words))context('Audit log')
  if(/\b(?:support|available in|translated into|languages?\s*:)\s+(?:English|Tamil|Hindi|French|Spanish|German|Kannada|Telugu|Malayalam|Arabic)\b/i.test(words))context('Languages')
  if(/\b(?:work|works|operate|available|usable|function)\s+offline\b/i.test(words))context('Offline')
  if(/\bWCAG\s+\d(?:\.\d)?(?:\s+A{1,3})?\b/i.test(words))context('Accessibility')
  if(releaseCount.test(words))add('Pages','Unclear',s,at)
  if(routeHere)context('Form destination')
  if(approves.test(words))context('Booking approval')
  else if(humanApproval.test(words)||passiveApproval.test(words))context('Approval')
  const page=namedPage.exec(words)||requiredNamedPage.exec(words)
  const custom=page&&!knownPage.test(page[1])&&!pageCount.test(page[1])
  const pageStart=custom?page[0].lastIndexOf(page[1]):-1
  const pageEnd=custom?pageStart+page[1].length:-1
  if(custom){
   const label=role==='Required'&&/\b(?:already exists?|is already (?:live|built))\b/i.test(words.slice(pageEnd))?'Unclear':role
   add('Custom page',label,label==='Required'?s.slice(pageStart,pageEnd):s,at+(label==='Required'?pageStart:0))
  }
  if(eligible&&!words.endsWith('?')&&/\bvisitors? (?:can|must|should|will|need to|needs to) (?:be able to )?(?:see|view|read|browse|compare|find|learn|check|explore|request|submit|contact|watch|join|apply|register|buy|order|sign|book|reserve|download)\b/i.test(words))context('Visitor goal')
  if(windowRule.test(words)&&hours.test(words))context('Availability')
  if(datasets.test(words))context('Data source')
  if(criteria.test(words)&&!/\b(?:TBD|unknown|unspecified|not decided)\b/i.test(words))context('Acceptance')
  if(/\b(?:staff|admins?|members?|employees?|clients?|customers?|managers?|teachers?|students?)\b.{0,28}\b(?:sign[ -]?in|log[ -]?in|access)\b/i.test(words))context('Access rules')
  // A contact form or gallery is not automatically a named page.
  const namedPages=words.replace(/\b(?:contact|enquiry|signup|registration|feedback) forms?\b/gi,'').replace(/\b(?:photo|image) galler(?:y|ies)\b/gi,'')
  if(/\bpages?\b/i.test(namedPages)&&(namedPages.match(pageName)||[]).length>=2&&!/\b(?:with a|with an|form and a|a gallery)\b/i.test(words))context('Page details')
  for(const v of words.matchAll(vague)){
   const runtimeSpeed=/^quickly$/i.test(v[0])&&/\b(?:deliver messages|respond|load|render|process requests)\s+$/i.test(words.slice(0,v.index))
   const isDate=!runtimeSpeed&&dateWord.test(v[0])
   add(isDate?'Timing':'Quality','Unclear',v[0],at+v.index)
  }
  const collect=/\b(?:collects?|captures?|asks? for|records?|fields?\s*(?:include|are|:))\s*(.*)/i.exec(words)
  const inline=/\b(?:forms?\s+(?:with|requiring)|include)\s+(.+?)\s+fields?\b/i.exec(words)
  const shorthand=(fieldContext || /^(?:no|not|never|without|exclude|except)\s+(?:an? |the )?(?:(?:credit |debit )?card numbers?|(?:home|postal|shipping) address(?:es)?)\b/i.test(words)) && /^(?:no|not|never|without|exclude|except)\s+(?:an? |the )?(?:phone|mobile|e-?mails?|names?|messages?|company|(?:home |postal |shipping )?address(?:es)?|(?:credit |debit )?card numbers?)\b/i.test(words)
  const collection=(collect?.[1]||inline?.[1]||(shorthand?words:'')).split(/\b(?:and )?(?:send|use|route|forward|deliver|email to|enable|add|display|show|or send)\b/i)[0]
  const names=fieldNames.filter(([,re])=>re.test(collection))
  for(const [field] of names)add('Contact fields',role,s,at,field)
  // Only bare field names in an unconditional passive prohibition; actor-
  // scoped and conditional clauses need separate evidence, not global bans.
  const passiveCollection=/^(?:(?:the\s+)?(names?|email(?: address(?:es)?)?|phone(?: numbers?)?|mobile(?: numbers?)?|(?:credit |debit )?card numbers?|(?:home |postal |shipping )?address(?:es)?)\s+(?:must|shall|may)\s+not be collected|no\s+(names?|email(?: address(?:es)?)?|phone(?: numbers?)?|mobile(?: numbers?)?|(?:credit |debit )?card numbers?|(?:home |postal |shipping )?address(?:es)?)\s+(?:may|must|shall)\s+be collected)$/i.exec(words)
  if(passiveCollection)for(const [field,re] of fieldNames)if(re.test(passiveCollection[1]||passiveCollection[2]))add('Contact fields','Excluded',s,at,field)

  fieldContext=!!names.length
  const paymentEmail=/\bpayment\s+(?:(?:confirmation|notification)\s+)?e-?mails?\b/i.exec(words)
  const emailSend=/\b(?:send|deliver|sending)\s+(?:(?:confirmation|notification|reminder|marketing|payment(?:\s+(?:confirmation|notification))?)\s+)?(?:e-?mails?|(?:notifications?|reminders?)\s+(?:by|via)\s+e-?mail)\b/i
  const reminderQuestion=(s.endsWith("?")||/^[ \t]*\?/.test(source.slice(at+s.length)))&&/^(?:please\s+)?(?:include|send|provide|add|enable|schedule|set up)\s+(?:\w+\s+){0,2}reminders?\b/i.test(words)
  if(reminderQuestion){add('Reminders','Unclear',s,at);continue}
  const reminderAction=/\b(?:send|provide|schedule|set up|enable|add)\b[^.!?]*\breminders?\b/i.test(words)
  if(/^(?:no|without)\s+outbound\s+e-?mail$/i.test(words)||emailSend.test(words)||reminderAction&&emailReminderChannel.test(words)||negative.test(words)&&/\b(?:use|via|by|over|using)\s+e-?mail\b/i.test(words))add('Outbound email',role,s,at)
  if(smsProhibition.test(words))add('Outbound SMS','Excluded',s,at)
  if(reminderAction)add('Reminders',role,s,at)
  const sharedOptional=optionalFeatureList(words)
  for(const [id,re] of terms) {
   if(owner&&['Report','Design'].includes(id))continue
   if(retention&&['Timing','Store'].includes(id))continue
   if(id==='Timing'&&/\b(?:retention|delete after|keep (?:the )?(?:data|records)|retain|opening hours|open \d|warranty|free trial|per week)\b/i.test(words)&&!/\b(?:launch|deliver|due|deadline)\b/i.test(words))continue
   if(id==='Booking'&&/\bcancel (?:their |a |the )?(?:bookings?|appointments?|reservations?)\b/i.test(words))continue
   if(id==='Booking'&&approves.test(words)&&!/\b(?:add|create|build)\b/i.test(words))continue
   for(const hit of words.matchAll(new RegExp(re.source,'gi'))){
    if(facts.length>=140){limited=true;break}
    if(custom&&hit.index>=pageStart&&hit.index+hit[0].length<=pageEnd&&!constraintIds.has(id))continue
    // A booking noun modifying a reminder does not commission or
    // prohibit the separate capability to make a booking.
    if(id==='Booking'&&reminderAction&&/^\s+reminders?\b/i.test(words.slice(hit.index+hit[0].length)))continue
    // Explicit order-history storage is a data policy, not a storefront.
    if(id==='App'&&/^platform$/i.test(hit[0])&&/\bwebsite\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^\s+(?:all |the )?(?:user |client |raw )?(?:telemetry|analytics|clickstream)\b/i.test(words.slice(hit.index+hit[0].length)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^(?:please\s+)?(?:(?:do not|don't|don’t|never|must not)\s+)?store\s+(?:(?:the|any|all)\s+)?order histor(?:y|ies)$/i.test(words))continue
    if(id==='Payments'&&paymentEmail&&hit.index===paymentEmail.index)continue
    if(id==='Login'&&/^sign[ -]?up$/i.test(hit[0])&&/\b(?:on|during|at)\s*$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^e-?commerce$/i.test(hit[0])&&/\bstore\b/i.test(words))continue
    // A named feature followed by 'system' is one deliverable, not a second app.
    if(id==='App'&&/^systems?$/i.test(hit[0])&&/\b(?:log[ -]?in|sign[ -]?in|authentication|notifications?|booking|appointment|reservation)\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='App'&&/^system$/i.test(hit[0])&&approves.test(words))continue
    if(id==='App'&&/^api$/i.test(hit[0])&&(datasets.test(words)||/^(?:the )?api response time (?:must|shall) be /i.test(words)))continue
    // A report as a deliverable differs from a verb such as "report errors".
    // Require an explicit deliverable command, passive requirement or direct exclusion.
    if(id==='Report'){
     const before=words.slice(0,hit.index),after=words.slice(hit.index+hit[0].length)
     const commission=/\b(?:build|create|set up|generate|prepare|produce|design|make|develop|add|include|implement|provide)\s+(?:(?!to\b|and\b|or\b|can\b|must\b|should\b|will\b|not\b)(?:[a-z][a-z'-]{0,28}|\d{1,3})\s+){0,6}$/i.test(before)
     const stated=/^\s*(?:is|are)\s+(?:explicitly\s+)?(?:required|needed|not required|not needed)\b|^\s*(?:must|shall|should)\s+(?:not\s+)?be\s+(?:generated|created|prepared|produced|included)\b/i.test(after)
     const excluded=/^\s*(?:no|without|exclude|omit|skip)\s+(?:(?:a|an|the|weekly|monthly|daily|pdf|automated)\s+){0,5}$/i.test(before)&&!/^\s+(?:sharing|sending|delivery|access|upload)/i.test(after)
     const tentative=/^(?:(?:we|i|they|the client)\s+)?(?:may|might|could)\s+(?:need|want|request)\s+(?:(?:an?|the|automated|scheduled|weekly|monthly|daily|pdf|sales)\s+){0,4}$/i.test(before)&&!after.trim()
     if(tentative){add('Report','Unclear',s,at);continue}
     const declared=/^(?:the client|our client|we)\s+(?:requires?|needs?)\s+(?:a |an |the )?(?:dedicated |automated |scheduled )?$/i.test(before)&&/^\s+generation\s+(?:module|feature|service)\b/i.test(after)
     if(!commission&&!stated&&!excluded&&!declared)continue
    }
    if(id==='Design'&&datasets.test(words)&&/^spreadsheet/i.test(hit[0]))continue
    if(id==='App'&&/^platform$/i.test(hit[0])&&/\bwebsite\s+$/i.test(words.slice(0,hit.index)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/^\s+(?:all |the )?(?:user |client |raw )?(?:telemetry|analytics|clickstream)\b/i.test(words.slice(hit.index+hit[0].length)))continue
    if(id==='Store'&&/^store$/i.test(hit[0])&&/\bstore\s+(?:(?:a|an|the|all|any|user|session|customer|client)\s+)*(?:data|personal|order details|contact details|submissions|emails?|responses|files|cookies?|tokens?|credentials?|passwords?|records?|logs?|preferences?|settings?)\b/i.test(words))continue
    if(id==='Timing'&&/^if .{1,85}\boutage (?:exceeding|lasting|longer than|over) .{1,38}\b(?:seconds?|minutes?|hours?|days?),\s*fall ?back to /i.test(words)&&hit.index<words.indexOf(','))continue
    if(id==='Timing'&&/\bWCAG\s*$/i.test(words.slice(0,hit.index)))continue
    if(id==='Timing'&&/[$₹£€]\s*$/.test(words.slice(0,hit.index)))continue
    if(id==='App'&&/^(?:portal|app|platform|system)$/i.test(hit[0])&&
      /\b(?:on|in|through|via)\s+(?:the|this|our|your)\s*$/i.test(words.slice(0,hit.index))&&
      /^(?:please\s+)?(?:do not|don't|don’t|never)\s+(?:take|accept|process|enable|offer|support|allow)\s+[^.;]{0,70}\b(?:payments?|checkout)\b/i.test(words))continue
    if(id==='App'&&/^system$/i.test(hit[0])&&/^(?:however, )?(?:the |our )?system architecture (?:must|should|shall) (?:guarantee )?support (?:for )?(?:up to |at least )?\d+ concurrent users\b/i.test(words)){
     add('Capacity','Constraint',s,at);continue
    }
    // A quality statement about the existing system does not order a new app.
    if(id==='App'&&/^system$/i.test(hit[0])&&/^(?:the |our )?system (?:must|should|shall) (?:feel|look|seem) \w+/i.test(words)){
     add('Quality','Unclear',s,at);continue
    }
    let kind=sharedOptional.has(id)?'Unclear':kindFor(id,hit,words,owner)
    // Resolve a parallel omission only when its predicate is explicit.
    if(kind==='Required'&&/^(?:the )?$/i.test(words.slice(0,hit.index))&&/^\s+(?:is|are) not$/i.test(words.slice(hit.index+hit[0].length))){
     const prior=source.slice(Math.max(0,at-100),at)
     kind=/\b(?:is|are) (?:required|needed|included|allowed),?\s+but\s+$/i.test(prior)?'Excluded':'Unclear'
    }
    if(!(id==='Data migration'&&kind==='Excluded'&&/out of scope for phase \d+$/i.test(words))&&restricted.test(words.slice(hit.index+hit[0].length))&&restricted.test(words.slice(hit.index+hit[0].length).split(/\b(?:and|with|including|without)\b/i)[0]))kind='Unclear'
    if(kind==='Context'){add('Existing work','Constraint',s,at);continue}
    if(owner&&!constraintIds.has(id)&&kind==='Constraint')continue
    if(!owner && kind==='Required' && /^(?:contact|reach|send (?:it|the files)|email) (?:us|me|at)\b/i.test(words))continue
    if(id==='Login'&&kind==='Required'&&!loginAudience(words)&&/^(?:only |the )?(?:staff|admins?|members?|employees?|clients?|customers?|managers?|teachers?|students?)\b/i.test(words))continue
    // Keep exact role-qualified Export clauses intact for later comparison.
    const exportRole = (id==='Export' ? scopedExportRole(words,kind)||(kind==='Required'&&explicitExportAllow(words)?.role) : '')||explicitScope(id,words)
    if(id==='Chat'&&kind==='Required'){
     const audience=/^\s+for (?:all )?[a-z -]{1,35} (?:visitors|users|customers|members)$/i.exec(words.slice(hit.index+hit[0].length))
     if(audience){
      add(id,kind,s.slice(hit.index),at+hit.index);continue
     }
    }
    const exact=kind==='Required'||(kind==='Constraint'&&['Technology','Layout','Pages'].includes(id))
    const fullFeature=['File upload','Password reset','Cancellation','Wishlist','Report'].includes(id)
    // Preserve individual quantity offsets in coordinated bound clauses, even
    // when the clause's negation initially makes a quantity uncertain.
    const scopedPageToken=id==='Pages'&&/\b(?:at least|at most|minimum|maximum|no more than|no fewer than|exactly|more than|less than|fewer than|up to)\b/i.test(words)&&[...words.matchAll(new RegExp(pageCount.source,'gi'))].length>1
    add(id,kind,(exact&&!fullFeature&&!exportRole||scopedPageToken)?hit[0]:s,(exact&&!fullFeature&&!exportRole||scopedPageToken)?at+hit.index:at)
   }
  }
  // Preserve explicit user actions outside the predefined feature vocabulary.
  // Only complete, positive actor/action phrases qualify. Other phrases need review.
  if(facts.length===start&&eligible){
   const action=/^(?:the |our )?(?:users?|visitors?|customers?|members?|applicants?|employees?|students?|staff|admins?|patients?|subscribers?|editors?)\s+(?:must|should|can|will|need to|needs to)\s+(?:be able to\s+)?(?:change|edit|update|submit|upload|view|read|download|request|compare|select|choose|track|save|share|approve|reject|manage|create|remove|delete|report|invite|join|access|print|browse)\s+\S.{0,250}$/i.test(words)
   if(action)add('User action','Required',s,at,'Action '+(facts.filter(f=>f.id==='User action').length+1))
  }
  if(facts.length===start && !/^(\W*client (?:note|request|message|brief|email):|\W*request:)$/i.test(words))add('Review wording','Unclear',s,at)
 }
 if(limited){
  // A later exclusion may have been lost. Do not issue a partial checklist.
  return {limited:true,facts:[],gaps:['Shorter request'],tasks:[],questions:[],choices:[]}
 }
 const active=id=>facts.some(f=>f.id===id&&f.kind==='Required')
 const present=(id,kind)=>facts.some(f=>f.id===id&&f.kind===kind)
 const confirmed=re=>decisions.some(c=>c.eligible&&re.test(c.words))
 // A global prohibition covers explicitly named storage fields, even if a different field is requested.
 if(facts.some(f=>f.id==='Data storage'&&f.kind==='Excluded'&&!f.field)){
  for(const f of facts.filter(f=>f.id==='Data storage'&&f.kind==='Required'&&f.field)){
   f.kind='Unclear';f.conflict=true
   ask(findingKey(f),'The request prohibits storing data or names. Is storage of '+f.field+' permitted?',11,'A global storage restriction covers this named field.')
  }
 }
 // Hold explicit named integration commands, not independent payment tasks.
 if(present('External APIs','Excluded')&&!present('Payments','Excluded')){
  let affected=false
  for(const c of decisions.filter(c=>c.eligible&&/^(?:please\s+)?integrate\s+(?:Stripe|PayPal|Razorpay)$/i.test(c.words))){
   for(const f of facts.filter(f=>f.id==='Payments'&&f.kind==='Required'&&f.at>=c.at&&f.at+f.quote.length<=c.at+c.s.length)){
    f.kind='Unclear';f.at=c.at;f.quote=c.s;affected=true
   }
  }
  if(affected)ask('Payments','How should the named payment integration work without external APIs, or is an exception permitted?',11,'The provider is requested but the integration method must respect the explicit external API exclusion.')
 }
 // Match only direct recurring deliveries with the same explicit object and payload.
 const deliveryKey=q=>{
  const m=reportDelivery.exec(q)
  return m&&/^an?\s+/i.test(m[2])&&reportCadence.test(m[3])?[m[2],m[3]].map(v=>v.toLowerCase().replace(/\s+/g,' ').trim()).join('\0'):''
 }
 const globalEmailBan=facts.some(f=>f.id==='Outbound email'&&f.kind==='Excluded'&&/^(?:do not|don't|don’t|never)\s+(?:send|deliver)\s+(?:any\s+)?e-?mails?$/i.test(f.quote))
 for(const positive of facts.filter(f=>f.id==='Report'&&f.kind==='Required'&&deliveryKey(f.quote))){
  const key=deliveryKey(positive.quote)
  const denies=facts.filter(f=>f.id==='Report schedule'&&f.kind==='Excluded'&&deliveryKey(f.quote)===key)
  const emailed=/^(?:please\s+)?email\s/i.test(positive.quote)||/\bemail\s+report\b/i.test(positive.quote)
  if(!denies.length&&!(emailed&&globalEmailBan))continue
  const sameClause=facts.filter(f=>f.id==='Report schedule'&&f.kind==='Constraint'&&f.at>=positive.at&&f.at+f.quote.length<=positive.at+positive.quote.length)
  for(const f of [positive,...denies,...sameClause]){f.kind='Unclear';f.conflict=true}
  const q=denies.length?'The same recurring report delivery is requested and prohibited. Should it be sent?':'The email report is requested but sending email is prohibited. Which delivery channel is permitted?'
  const reason=denies.length?'Recipient and schedule match in both commands.':'The request explicitly rules out its proposed delivery channel.'
  ask('Report',q,11,reason);ask('Report schedule',q,11,reason)
 }
 const revokedRoute=decisions.some(c=>negative.test(c.words)&&/\b(?:submissions|entries|responses|leads)\b/i.test(c.words)&&/\b(?:send|route|forward|deliver)\b/i.test(c.words))
 if(revokedRoute)for(const f of facts)if(f.id==='Form destination'&&f.kind==='Constraint')f.kind='Unclear'
 // Hold only the explicit SMS reminder clause; other confirmed channels may remain.
 if(present('Outbound SMS','Excluded')){
  const affected=facts.filter(f=>f.id==='Reminders'&&f.kind==='Required'&&smsReminderChannel.test(f.quote))
  if(affected.length){
   affected.forEach(f=>{f.kind='Unclear';f.conflict=true;for(const g of facts)if(g.id==='Outbound email'&&g.kind==='Required'&&g.at===f.at&&g.quote===f.quote)g.kind='Unclear'})
   // Keep both clauses in the conflict record. Only block the whole task group
   // when there is no separately confirmed reminder channel.
   recordConflict('SMS reminder channel',[...affected,...facts.filter(f=>f.id==='Outbound SMS'&&f.kind==='Excluded')],facts.some(f=>f.id==='Reminders'&&f.kind==='Required')?[]:['Reminders'],'SMS is both requested and explicitly prohibited.')
   ask('Reminders','The request specifies and prohibits SMS reminders. Which channel is permitted?',11,'One channel is both requested and excluded.')
  }
 }
 // A channel-specific prohibition need not ban reminders using a different channel.
 const reminderAllows=facts.filter(f=>f.id==='Reminders'&&f.kind==='Required')
 for(const deny of facts.filter(f=>f.id==='Reminders'&&f.kind==='Excluded')){
  const channels=reminderChannels(deny.quote)
  if(channels.length&&reminderAllows.length&&reminderAllows.every(f=>!reminderChannels(f.quote).some(c=>channels.includes(c))))deny.kind='Constraint'
 }
 const emailProhibited=present('Outbound email','Excluded')
 const conflictChannel=emailProhibited&&facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&emailReminderChannel.test(f.quote))
 const reminderOnlyEmailConflict=conflictChannel&&facts.filter(f=>f.id==='Outbound email'&&f.kind==='Required').every(f=>emailReminderChannel.test(f.quote))
 if(conflictChannel){
  for(const f of facts)if(f.id==='Reminders'&&f.kind==='Required'&&emailReminderChannel.test(f.quote))f.kind='Unclear'
  missing('Reminder channel','The request specifies and prohibits email reminders. Which channel is permitted?',11,'One channel is both requested and excluded.')
 }
 // Compare only explicitly stated total budgets in the same currency.
 const totalBudgets=facts.filter(f=>f.id==='Budget'&&f.kind==='Constraint'&&/\b(?:total budget|overall budget|maximum budget|budget)\b/i.test(f.quote)&&!/\b(?:per|monthly|annual|phase|deposit|remaining|range|between|from|or)\b/i.test(f.quote))
 const budgetValue=f=>{
  const m=f.quote.match(/(₹|\$|£|€|\bINR|\bUSD|\bEUR|\bGBP|\bRs\.?)\s*(\d[\d,]*(?:\.\d+)?)(k)?/i)
  if(!m){
   const suffix=f.quote.match(/\b(\d[\d,]*(?:\.\d+)?)\s+(USD|INR|EUR|GBP)\b/i)
   return suffix?{currency:suffix[2].toUpperCase(),value:Number(suffix[1].replace(/,/g,''))}:null
  }
  const currency= /^(?:₹|inr|rs\.?)/i.test(m[1])?'INR':/^(?:\$|usd)/i.test(m[1])?'USD':m[1]==='£'?'GBP':m[1]==='€'?'EUR':m[1].toUpperCase()
  return {currency,value:Number(m[2].replace(/,/g,''))*(m[3]?1000:1)}
 }
 const currencies=new Set(totalBudgets.map(f=>budgetValue(f)?.currency).filter(Boolean))
 if(currencies.size>1)ask('Budget','Which currency is authoritative, and are these separate budgets?',10,'Amounts in different currencies cannot be compared without an agreed conversion basis.')
 for(const currency of currencies){
  const bounds=totalBudgets.filter(f=>budgetValue(f)?.currency===currency).map(f=>({f,n:budgetValue(f).value,op:/\b(?:at most|maximum|must not exceed|shall not exceed)\b/i.test(f.quote)?'at most':/\b(?:at least|minimum)\b/i.test(f.quote)?'at least':'exactly'}))
  const affected=incompatibleBounds(bounds)
  if(affected.length){
   affected.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
   ask('Budget','The stated budget amounts differ. Which total budget applies?',10,'The budget constraints have no common feasible amount.')
  }
 }
 const permissions=facts.filter(f=>f.permission)
 for(const f of permissions)for(const g of permissions){
  const a=f.permission,b=g.permission
  if(a.actor===b.actor&&a.action===b.action&&((a.object===b.object&&(a.mode==='deny')!==(b.mode==='deny'))||(a.object!==b.object&&a.mode==='only'&&b.mode!=='deny'))){
   f.kind=g.kind='Unclear';f.conflict=g.conflict=true
   ask('Access rules','Which access permission applies to '+a.actor+' for '+a.object+'?',10,'The stated permissions overlap a prohibition or an exclusive resource restriction.')
  }
 }
 const retryPolicies=facts.filter(f=>f.id==='Retry policy'&&f.condition)
 for(const trigger of new Set(retryPolicies.map(f=>f.condition.trigger))){
  const group=retryPolicies.filter(f=>f.condition.trigger===trigger)
  const affected=incompatibleBounds(group.map(f=>({f,n:f.condition.limit,op:f.condition.operator||'exactly'})))
  if(affected.length){
   affected.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
   ask('Retry policy','Which retry limit applies to '+trigger+'?',10,'The same runtime trigger has different retry limits.')
  }
 }
 const retentionRules=facts.filter(f=>f.id==='Retention'&&f.kind==='Constraint').map(f=>({f,m:/^(delete|retain) (?:all )?personal data (?:after|for) (\d+) days?$/i.exec(f.quote)})).filter(x=>x.m)
 for(const a of retentionRules)for(const b of retentionRules)if(a.m[1].toLowerCase()==='delete'&&b.m[1].toLowerCase()==='retain'&&Number(a.m[2])<Number(b.m[2])){
  a.f.kind=b.f.kind='Unclear';a.f.conflict=b.f.conflict=true
  ask('Retention','Which personal-data retention period applies?',10,'Deletion precedes the required retention period.')
 }
 // Compare explicit concurrent capacity bounds without treating minima as exact values.
 const capacityTargets=facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint')
 const implicitCapacity=capacityTargets.filter(f=>!/\b(?:at least|at most|exactly)\b/i.test(f.quote))
 if(capacityTargets.length>1&&implicitCapacity.length){
  const amounts=new Set(capacityTargets.map(f=>Number(f.quote.match(/(\d[\d,]*)\s+concurrent users?/i)?.[1].replace(/,/g,''))))
  if(amounts.size>1){
   implicitCapacity.forEach(f=>{f.kind='Unclear'})
   ask('Capacity','Is the unqualified concurrent-user target a minimum, maximum or exact value?',10,'Different capacity targets need explicit scope before reconciliation.')
  }
 }
 const capacityBounds=facts.filter(f=>f.id==='Capacity'&&f.kind==='Constraint').map(f=>{
  const m=f.quote.match(/\b(at least|at most|exactly)\s+(\d[\d,]*)\s+concurrent users?\b/i)
  return m?{f,op:m[1].toLowerCase(),n:Number(m[2].replace(/,/g,''))}:null
 }).filter(Boolean)
 const incompatibleCapacity=incompatibleBounds(capacityBounds)
 if(incompatibleCapacity.length){
  incompatibleCapacity.forEach(({f})=>{f.kind='Unclear';f.conflict=true})
  ask('Capacity','The minimum concurrent capacity exceeds the maximum. Which bound applies?',11,'The explicit capacity bounds cannot both hold.')
 }
 // Associate page constraints with an explicitly named deliverable; use
 // a single unambiguous project only for a short, unqualified follow-up.
 const pageScope=text=>{
  const ids=[]
  if(/\b(?:website|web site|site|landing page)\b/i.test(text))ids.push('Website')
  if(/\b(?:brochure|poster|leaflet|flyer)\b/i.test(text))ids.push('Design')
  if(/\b(?:app|application)\b/i.test(text))ids.push('App')
  if(/\b(?:store|catalogue|catalog)\b/i.test(text))ids.push('Store')
  return ids.length===1?ids[0]:''
 }
 const possiblePageScopes=[...new Set(facts.filter(f=>f.kind==='Required'&&['Website','Design','App','Store'].includes(f.id)).map(f=>f.id))]
 const pageFacts=facts.filter(f=>f.id==='Pages')
 // For a coordinated clause, bind only a grammatical quantity phrase to
 // its directly named noun, never to whichever deliverable happens to be nearest.
 // Extend the source span so that the classification can be verified in-place.
 const pageObject='(?:mobile app(?:lication)?|web app(?:lication)?|website|web site|landing page|site|app(?:lication)?|brochure|poster|leaflet|flyer|(?:online )?store|catalogue|catalog)'
 const adjacentPageObject=(f,c)=>{
  const offset=f.at-c.at,end=offset+f.quote.length
  const before=c.quote.slice(0,offset),after=c.quote.slice(end)
  if(offset<0||c.quote.slice(offset,end)!==f.quote)return null
  let left=null,right=null
  if(/-pages?$/i.test(f.quote)){
   const m=new RegExp('^\\s+('+pageObject+')\\b','i').exec(after)
   if(m)right={scope:pageScope(m[1]),start:offset,end:end+m[0].length}
  }else{
   const m=new RegExp('^\\s+for\\s+(?:(?:the|a|an)\\s+)?('+pageObject+')\\b','i').exec(after)
   if(m&&!new RegExp('^\\s+(?:and|or)\\s+(?:(?:the|a|an)\\s+)?'+pageObject+'\\b','i').test(after.slice(m[0].length)))right={scope:pageScope(m[1]),start:offset,end:end+m[0].length}
  }
  const m=new RegExp('\\b('+pageObject+')\\s+with\\s*$','i').exec(before)
  if(m&&!/\b(?:and|or)\s*$/i.test(before.slice(0,m.index)))left={scope:pageScope(m[1]),start:m.index,end}
  if(left&&right&&left.scope!==right.scope)return null
  return right||left
 }
 for(const f of pageFacts){
  const c=clauseOf(f),explicit=pageScope(c.quote)
  // Compound clauses with mixed bound language need explicit clarification;
  // the existing clause-wide bound parser cannot safely assign two operators.
  const compoundBounds=/\b(?:at least|at most|maximum|minimum|max|min|up to|no more than|no fewer than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\b/i
  const local=!explicit&&!compoundBounds.test(c.quote)?adjacentPageObject(f,c):null
  if(local?.scope){
   f.scope=local.scope;f.at=c.at+local.start;f.quote=c.quote.slice(local.start,local.end)
  }else f.scope=explicit||(possiblePageScopes.length===1?possiblePageScopes[0]:'')
 }
 const launchTargets=()=>{const ids=['Website','App','Store'].filter(id=>facts.some(f=>f.id===id&&f.kind==='Required'));return ids.length===1?ids:[]}
 // Compare only equivalent launch milestones with comparable dates.
 const launches=facts.filter(f=>f.id==='Launch date'&&f.kind==='Constraint')
 const contradictoryLaunches=launches.filter(f=>{
  const a=launchDateKey(f.quote)
  return launches.some(g=>{
   const b=launchDateKey(g.quote)
   return a&&b&&(a.month!==b.month||a.day!==b.day||a.year!==null&&b.year!==null&&a.year!==b.year)
  })
 })
 if(contradictoryLaunches.length){
  contradictoryLaunches.forEach(f=>{f.kind='Unclear';f.conflict=true})
  // The integrated product has a separate Launch readiness item. Keep the
  // original standalone classifier contract for historical regression consumers.
  recordConflict('Launch dates',contradictoryLaunches,separateReleaseDates?['Launch']:launchTargets(),'The same launch has incompatible dates.')
  ask('Launch date','The stated launch dates differ. Which launch date applies?',11,'Multiple explicit dates refer to the same launch milestone.')
 }
 // Compare only a resolved launch with an explicit, year-qualified required
 // content delivery date. Optional content and deadlines phrased as "by" do not qualify.
 if(launches.length&&!contradictoryLaunches.length&&facts.some(f=>f.id==='Website'&&f.kind==='Required')){
  const dayValue=d=>d?.year?Date.UTC(d.year,d.month-1,d.day):NaN
  const launch=launches.find(f=>launchDateKey(f.quote)?.year)
  const launchDay=dayValue(launch&&launchDateKey(launch.quote))
  const late=facts.filter(f=>f.id==='Content delivery'&&f.kind==='Constraint').filter(f=>{
   const date=(requiredContentDelivery.exec(f.quote)||passiveRequiredContentDelivery.exec(f.quote))?.[1]
   return date&&dayValue(launchDateKey('Launch date is '+date))>launchDay
  })
  if(late.length){
   for(const f of [launch,...late]){
    add('Launch schedule','Unclear',f.quote,f.at)
    facts[facts.length-1].conflict=true
   }
   recordConflict('Launch schedule',[launch,...late],['Website'],'Required content arrives after launch.')
   ask('Launch schedule','Required content arrives after launch. Can the content arrive earlier, or should launch move?',12,'The stated launch is earlier than the delivery of required content.')
  }
 }
 // Reconcile explicit final deadlines, not distinct launch or review milestones.
 const deadlines=facts.filter(f=>f.id==='Timing'&&f.kind==='Constraint'&&/\b(?:final deadline|deadline|final delivery|deliver by|due by|due)\b/i.test(f.quote)&&!/\b(?:phase|draft|review|milestone|deposit|payment|invoice|or|between|before|after)\b/i.test(f.quote))
 const deadlineKey=f=>{
  const iso=f.quote.match(/\b([1-9]\d{3})-(\d{2})-(\d{2})\b/)?.[0]
  if(iso){const d=launchDateKey('Launch date is '+iso);return d?d.year+'-'+launchMonths[d.month-1]+'-'+d.day:null}
  const numeric=f.quote.match(/\b\d{1,2}[/.–-]\d{1,2}[/.–-]\d{4}\b/)?.[0]
  if(numeric){
   const d=numericCalendarKey(numeric)
   return d?d.year+'-'+launchMonths[d.month-1]+'-'+d.day:null
  }
  const token=f.quote.match(calendar)?.[0]
  if(!token||dateIsUncertain(token))return null
  const [day,year]=token.match(/\d+/g).map(Number)
  if(!year)return null
  const month=token.match(new RegExp(MONTH,'i'))?.[0].slice(0,3).toLowerCase()
  return year+'-'+month+'-'+day
 }
 const dated=deadlines.filter(f=>deadlineKey(f))
 if(new Set(dated.map(deadlineKey)).size>1){
  dated.forEach(f=>{f.kind='Unclear';f.conflict=true})
  ask('Timing','The stated delivery deadlines differ. Which final date applies?',10,'Multiple explicit delivery dates need reconciliation.')
 }
 // Match conflicting technology constraints by named technology, not category.
 const technologyPattern=/\b(?:wordpress|shopify|webflow|react|figma|android|ios|python|excel|next\.js|elementor|flutter|vue\.?js|wix|squarespace)\b/gi
 const technologyNames=f=>[...f.quote.matchAll(technologyPattern)].map(m=>m[0].toLowerCase().replace(/\./g,''))
 const technologyFacts=facts.filter(f=>f.id==='Technology')
 const conflicts=[]
 for(const name of new Set(technologyFacts.flatMap(technologyNames))){
  const group=technologyFacts.filter(f=>technologyNames(f).includes(name))
  const positive=group.filter(f=>f.kind==='Constraint'),negative=group.filter(f=>f.kind==='Excluded')
  const affected=group.filter(f=>(f.kind==='Constraint'?negative:f.kind==='Excluded'?positive:[]).some(g=>!explicitScope('Technology',f.quote)||!explicitScope('Technology',g.quote)||explicitScope('Technology',f.quote)===explicitScope('Technology',g.quote)))
  if(affected.length)conflicts.push({name,group:affected})
 }
 if(conflicts.length){
  for(const {group} of conflicts)group.forEach(f=>{f.kind='Unclear';f.conflict=true})
  ask('Technology','The request both specifies and excludes '+conflicts.map(c=>c.name).join(', ')+'. Which technology is permitted?',10,'The same named technology has incompatible constraints.')
 }
 const counts={one:1,single:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10}
 const numberOfPages=f=>{const n=f.quote.match(pageCount)?.[0].split(/[ -]/)[0].toLowerCase();return counts[n]||Number(n)}
 const compoundPageLimit=/\b(?:at least|at most|maximum|minimum|max|min|up to|no more than|no fewer than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\b/i
 const localPageLimit=(c,f)=>{
  const offset=f.at-c.at
  if(offset<0||!pageCount.test(f.quote))return null
  const prefix=c.quote.slice(0,offset)
  const m=/\b(exactly|at least|minimum(?: of)?|min(?: of)?|no fewer than|at most|maximum(?: of)?|max(?: of)?|up to|no more than|must not exceed|shall not exceed|cannot exceed|more than|less than|fewer than)\s*$/i.exec(prefix)
  if(!m||/\b(?:not|never)\s*$/i.test(prefix.slice(0,m.index)))return null
  const token=m[1].toLowerCase()
  return {op:token==='exactly'?'exact':/^(?:at least|min|no fewer than|more than)/.test(token)?'at least':'at most',delta:token==='more than'?1:/^(?:less|fewer) than$/.test(token)?-1:0,start:m.index}
 }
 for(const scope of new Set(pageFacts.map(f=>f.scope))){
  const group=pageFacts.filter(f=>f.scope===scope), bounds=[]
  if(group.some(f=>releaseCount.test(f.quote)))continue
  for(const f of group){
   const n=numberOfPages(f),c=clauseOf(f)
   // For coordinated page limits, associate each operator with the immediately
   // following quantity instead of applying the first clause-wide operator to all.
   const siblings=group.filter(g=>{const other=clauseOf(g);return other.at===c.at})
   const multiple=siblings.length>1&&compoundPageLimit.test(c.quote)
   const local=multiple?localPageLimit(c,f):null
   if(multiple&&!siblings.every(g=>localPageLimit(c,g)||g.quantity)){
    f.kind='Unclear'
    ask('Pages','Which page-count limits apply to each deliverable?',10,'A compound page-count clause has an unresolved operator.')
    continue
   }
   const upper=/\b(?:at most|maximum|max(?:imum)? of|up to|no more than|must not exceed|(?:do not|must not|never) (?:include|build|deliver|exceed|have)(?: more than)?)\b/i.test(c.quote)&&(/\b(?:at most|maximum|max(?:imum)? of|up to|no more than|must not exceed|more than|exceed)\b/i.test(c.quote))
   const lower=/\b(?:at least|minimum|min(?:imum)? of|no fewer than|(?:do not|must not|never) (?:include|build|deliver|have) (?:less|fewer) than)\b/i.test(c.quote)
   const op=local?local.op:upper?'at most':lower?'at least':'exact'
   if(!Number.isFinite(n)||f.kind==='Excluded'&&op==='exact'||/\b(?:maybe|around|about|roughly|approx(?:imately)?|if|unless|either|or|optional)\b/i.test(c.quote))continue
   const boundValue=n+(local?.delta||0)
   f.quantity={value:boundValue,operator:op}
   if(op!=='exact'){f.kind='Constraint';if(local){const end=f.at-c.at+f.quote.length;f.at=c.at+local.start;f.quote=c.quote.slice(local.start,end)}else promoteQuote(f)}
   bounds.push({f,n:boundValue,op})
  }
  // Different named deliverables never share a constraint. If the request
  // contains multiple deliverables and no explicit scope, ask which one.
  if(!scope&&possiblePageScopes.length>1&&group.length){
   group.forEach(f=>{f.kind='Unclear'})
   ask('Pages','Which deliverable do the unassigned page counts apply to?',10,'Multiple deliverables make an unnamed quantity ambiguous.')
   continue
  }
  const affected=incompatibleBounds(bounds).map(x=>x.f)
  if(affected.length){
   recordConflict('Page counts',affected,scope?[scope]:[],'The explicit page-count constraints cannot both hold.')
   affected.forEach(f=>{f.kind='Unclear';f.conflict=true;promoteQuote(f)})
   ask('Pages','The request conflicts on pages'+(scope?' for '+scope.toLowerCase():'')+'. Which count applies?',11,'The same deliverable has incompatible page-count limits.')
  }
 }
 // Count only explicitly requested names on the same site. A limit is
 // not a target and a brochure's size cannot fill a website decision.
 const siteLists=facts.filter(f=>f.id==='Page details'&&f.kind==='Constraint'&&
  (pageScope(f.quote)==='Website'||!pageScope(f.quote)&&possiblePageScopes.length===1&&possiblePageScopes[0]==='Website')&&
  !/\b(?:possibly|maybe|might|optional|example|consider|or|could|if|unless|such as|suggested|instead|choose)\b/i.test(f.quote))
 const namesOnSite=new Set(siteLists.flatMap(f=>f.quote.match(pageName)||[]).map(n=>n.toLowerCase().replace(/ us$/,'')))
 const siteBounds=pageFacts.filter(f=>f.scope==='Website'&&f.kind==='Constraint'&&f.quantity)
 const exceeded=siteBounds.filter(f=>f.quantity.operator!=='at least'&&f.quantity.value<namesOnSite.size)
 if(exceeded.length&&!questions.has('Pages')){
  const group=[...exceeded,...siteLists]
  recordConflict('Page counts',group,['Website'],'More separate pages are named than the website scope allows.')
  group.forEach(f=>{f.kind='Unclear';f.conflict=true;promoteQuote(f)})
  ask('Pages','The list names '+namesOnSite.size+' pages. Which pages should be combined or removed, or should the agreed count change?',11,'The named website pages exceed the permitted count.')
 }
 // Explicit role and format overlap. Unknown roles are not assumed disjoint.
 const formatOf=f=>clauseOf(f).quote.match(/\b(PDF|CSV|Excel|XLSX)\b/i)?.[1].toLowerCase().replace(/^xlsx$/,'excel')
 const roleOf=f=>scopedExportRole(clauseOf(f).quote,f.kind)||explicitScope('Export',clauseOf(f).quote)||explicitExportAllow(clauseOf(f).quote)?.role||''
 const pairOverlaps=(a,b)=>{
  const ar=roleOf(a),br=roleOf(b),af=formatOf(a),bf=formatOf(b)
  // Only compare these role names as explicit scopes, not a hierarchy.
  return !(ar&&br&&ar!==br||af&&bf&&af!==bf)
 }
 
 for(const key of new Set(facts.map(findingKey))){
  const group=facts.filter(f=>findingKey(f)===key),{id,field}=group[0]
  if(id==='Pages'&&group.some(f=>releaseCount.test(f.quote))){
   group.forEach(f=>{f.kind='Unclear'})
   ask(key,'How many pages are in the first delivery, and which pages are deferred?',10,'The total scope and the initial release may be different.')
   continue
  }
  if(id==='Export'){
   const allows=group.filter(f=>f.kind==='Required'),denies=group.filter(f=>f.kind==='Excluded')
   if(allows.length&&denies.length){
    for(const f of denies)if(allows.every(g=>!pairOverlaps(g,f)))f.kind='Constraint'
   }
  }
  if(id==='Login'){
   const allows=group.filter(f=>f.kind==='Required')
   for(const f of group.filter(f=>f.kind==='Excluded'&&loginAudience(f.quote))){
    const denied=loginAudience(f.quote)
    if(allows.every(g=>{
     const clause=clauseOf(g).quote,actor=loginAudience(clause)
     return actor?actor!==denied:/^(?:please\s+)?(?:add|build|create|implement|include|enable)\s+(?:an?\s+|the\s+)?login$/i.test(clause)
    }))f.kind='Constraint'
   }
  }
  if(['Outbound email','Login','Notifications'].includes(id)){
   const allows=group.filter(f=>f.kind==='Required'),denies=group.filter(f=>f.kind==='Excluded')
   if(allows.length&&denies.length&&allows.every(f=>explicitScope(id,f.quote))&&denies.every(f=>explicitScope(id,f.quote))&&denies.every(f=>allows.every(g=>explicitScope(id,f.quote)!==explicitScope(id,g.quote)&&(id!=='Notifications'||explicitScope(id,f.quote).startsWith('channel:')===explicitScope(id,g.quote).startsWith('channel:')))))denies.forEach(f=>{f.kind='Constraint'})
  }
  if(group.some(f=>f.kind==='Excluded')&&group.some(f=>f.kind==='Required')){
   recordConflict(field?id+' · '+field:id,group,field?[]:[id],'The same requirement has incompatible affirmative and negative evidence.')
   group.forEach(f=>{f.kind='Unclear';f.conflict=true})
   if(id==='Outbound email'&&reminderOnlyEmailConflict)continue
   ask(key,'The request conflicts on '+(field||id.toLowerCase())+'. '+(id==='Data storage'?'Should these names be stored?':field?'Which fields should be collected?':'Which version applies?'),10,'The original wording supports incompatible interpretations.')
  }
 }
 // Exclusive grants can overlap in membership; ask rather than invent a role hierarchy.
 const exportGrants=facts.filter(f=>f.id==='Export'&&f.kind==='Required').map(f=>({f,grant:explicitExportAllow(f.quote)})).filter(x=>x.grant)
 const related=new Set()
 for(const a of exportGrants.filter(x=>x.grant.only))for(const b of exportGrants){
  if(a.grant.role!==b.grant.role&&a.grant.format===b.grant.format){related.add(a.f);related.add(b.f)}
 }
 if(related.size){
  for(const f of related)f.kind='Unclear'
  ask('Export','A format is restricted to one role but another role is also allowed. Is that role included in the restricted role, an exception, or excluded?',11,'Role membership is unspecified; the overlapping export permissions require confirmation.')
 }
 // Evidence-backed cross-clause dependency graph. A separately requested task
 // cannot remain confirmed when another clause explicitly gates that same task.
 const dependencyFacts=[]
 for(const c of decisions.filter(c=>c.externalGate)){
  const {task,prerequisite}=c.externalGate
  // Only an exact affirmative status for the same prerequisite clears it;
  // a review that merely finished, or a different review, is insufficient.
  const related=allClauses.filter(x=>new RegExp('^(?:the )?'+prerequisite+'\\s+','i').test(x.quote))
  const ready=related.some(x=>source[x.at+x.quote.length]!=='?'&&new RegExp('^(?:the )?'+prerequisite+' '+(prerequisite==='identity provider'?'(?:is ready|is available)':'(?:has passed|is approved|has been approved)')+'$','i').test(x.quote))
  const unsettled=related.some(x=>/\b(?:not|never|pending|failed|revoked|incomplete|unavailable|unknown|maybe)\b/i.test(x.quote))
  if(ready&&!unsettled)continue
  const affected=facts.filter(f=>f.id===task&&f.kind==='Required')
  for(const f of affected){f.kind='Unclear';f.dependency=true}
  if(!facts.some(f=>f.id===task&&f.kind==='Unclear')){
   add(task,'Unclear',c.s,c.at)
   const f=facts.find(f=>f.id===task&&f.at===c.at&&f.quote===c.s)
   if(f)f.dependency=true
  }
  gatedTasks.add(task)
  dependencyFacts.push({task,prerequisite:c.s,at:c.at})
  ask(task,'Has the '+prerequisite+' been confirmed, and can '+task.toLowerCase()+' proceed?',10,'An explicit external prerequisite is not confirmed.')
 }
 const dependencyPattern=/^(?:please\s+)?(.+?)\s+(?:(?:only )?after|not until|subject to|conditional on|depends on|requires?|needs?)\s+(.+)$/i
 for(const c of decisions){
  const m=dependencyPattern.exec(c.words)
  if(!m||!/(?:approval|approves?|sign[ -]?off|confirmation|confirms?|permission|consent)/i.test(m[2]))continue
  // A named product's release is not its development. Preserve the approval
  // constraint for the scoped release pass rather than blocking the build.
  if(/^(?:the\s+)?(?:website|site|app|mobile app)\s+(?:must|shall|can)\s+(?:go[ -]live|launch|be released)$/i.test(m[1])&&/^\s*(?:the\s+)?approval of\s+(?:(?:the|required|final)\s+){0,3}(?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?)$/i.test(m[2]))continue
  for(const [id,re] of terms){
   if(constraintIds.has(id)||!re.test(m[1]))continue
   const affected=facts.filter(f=>f.id===id&&f.kind==='Required')
   if(!affected.length)continue
   affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
   const dep=facts.find(f=>f.id==='Approval dependency'&&f.quote===c.s)
   if(dep&&!dependencyFacts.some(d=>d.task===id&&d.prerequisite===dep.quote))dependencyFacts.push({task:id,prerequisite:dep.quote,at:dep.at})
   ask(id,'Who must approve '+id.toLowerCase()+' before work starts, and where should that approval be recorded?',10,'A separate clause makes this task conditional on approval.')
  }
 }
 // Task-specific questions replace the generic approval question only when
 // every approval clause is accounted for; unassigned gates still need a question.
 const linkedApprovalOffsets=new Set(dependencyFacts.map(d=>d.at))
 const approvalClauses=facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
 if(approvalClauses.length&&approvalClauses.every(f=>linkedApprovalOffsets.has(f.at)))questions.delete('Approval dependency')
 // A matching standalone, undecided feature contradicts a separate explicit
 // commitment. Validate the exact category name; no co-occurrence inference.
 const unsettledTarget=f=>{
  const m=/^(?:(?:the|a|an)\s+)?(.{1,72}?)\s+(?:(?:is|are|will be)\s+(?:a possibility|under consideration|tentative)|remains\s+under consideration)$/i.exec(f.quote)
  if(!m)return ''
  return terms.some(([id,re])=>id===f.id&&!constraintIds.has(id)&&new RegExp('^(?:'+re.source+')$','i').test(m[1]))?m[1]:''
 }
 // Explicit uncertainty about the exact same standalone feature can
 // invalidate a previously requested task, in either clause order.
 for(const f of facts.filter(f=>f.kind==='Unclear'&&!f.conflict&&!f.field&&(/^(?:maybe|possibly|perhaps)\s+(?:add|include|enable|implement|build)\s+/i.test(f.quote)||/^(?:the )?[^,.!?]{1,70}\s+(?:is|are|will be)\s+optional$/i.test(f.quote)||optionalFeatureList(f.quote).has(f.id)||unsettledTarget(f)))){
  const unsettled=unsettledTarget(f)
  const target=unsettled||optionalFeatureList(f.quote).get(f.id)||f.quote.replace(/^(?:maybe|possibly|perhaps)\s+(?:add|include|enable|implement|build)\s+(?:an? |the )?/i,'').replace(/^(?:the )?([^,.!?]{1,70})\s+(?:is|are|will be)\s+optional$/i,'$1')
  const earlier=facts.filter(g=>g.kind==='Required'&&g.id===f.id&&!g.field&&g.quote.toLowerCase()===target.toLowerCase())
  if(!earlier.length)continue
  recordConflict(unsettled?'Unsettled or required':'Optional or required',[...earlier,f],[f.id],unsettled?'The same feature is both requested and still undecided.':'The same feature is both requested and marked optional.')
  for(const item of [...earlier,f]){item.kind='Unclear';item.conflict=true;promoteQuote(item)}
  ask(f.id,'Is '+target+' required for this release or still '+(unsettled?'undecided':'optional')+'?',11,'The same work is requested with different commitments.')
 }
 holdConflictTasks()
 const choices=[...new Set(facts.filter(f=>f.kind==='Required').map(findingKey))]
 for(const f of facts)if(f.kind==='Required'&&held.has(findingKey(f))){f.held=true;f.kind='Unclear'}
 // Propagate explicit, unambiguous task-to-task gates to a fixed point.
 // Do not infer links from co-occurrence or ambiguous category matches.
 const explicitExisting=new Set(facts.filter(f=>f.id==='Existing work').flatMap(f=>taskIds(f.quote)))
 for(const c of decisions.filter(c=>c.gate)){
  const {task,requires}=c.gate
  if(!facts.some(f=>f.id===task)){
   add(task,'Required',c.s,c.at)
   // The left-hand task is the explicitly gated deliverable. The right-hand
   // prerequisite still needs independent evidence; propagation holds the left. 
  }
  if(!facts.some(f=>f.id===requires)&&!explicitExisting.has(requires)){
   add(requires,'Unclear',c.s,c.at)
   const f=facts.find(f=>f.id===requires&&f.at===c.at&&f.quote===c.s)
   if(f)f.dependency=true
   ask(requires,'Is '+requires.toLowerCase()+' already available, or should it be explicitly included?',10,'A prerequisite mention alone does not authorize new scope.')
  }
 }
 const byTask=new Map()
 for(const f of facts){if(!byTask.has(f.id))byTask.set(f.id,[]);byTask.get(f.id).push(f)}
 const taskEdges=[],edgeKeys=new Set(),edgeEvidence=new Map(),inference=[]
 for(const c of decisions.filter(c=>c.gate)){
  const {task,requires}=c.gate,key=task+'\u0000'+requires
  if(!edgeKeys.has(key)){edgeKeys.add(key);taskEdges.push({task,requires});edgeEvidence.set(key,{at:c.at,quote:c.s})}
 }
 // Index facts and reverse edges once; each blocked category is visited once.
 const dependents=new Map()
 for(const edge of taskEdges){if(!dependents.has(edge.requires))dependents.set(edge.requires,new Set());dependents.get(edge.requires).add(edge.task)}
 // Tarjan strongly connected components: O(V+E) over the bounded task graph.
 const indices=new Map(),low=new Map(),stack=[],onStack=new Set(),cycleNodes=new Set()
 let index=0
 function visit(node){
  indices.set(node,index);low.set(node,index++);stack.push(node);onStack.add(node)
  for(const next of dependents.get(node)||[]){
   if(!indices.has(next)){visit(next);low.set(node,Math.min(low.get(node),low.get(next)))}
   else if(onStack.has(next))low.set(node,Math.min(low.get(node),indices.get(next)))
  }
  if(low.get(node)!==indices.get(node))return
  const component=[]
  let member
  do{member=stack.pop();onStack.delete(member);component.push(member)}while(member!==node)
  if(component.length>1)for(const id of component)cycleNodes.add(id)
 }
 for(const node of dependents.keys())if(!indices.has(node))visit(node)
 for(const start of cycleNodes){
  const affected=(byTask.get(start)||[]).filter(f=>f.kind==='Required')
  if(!affected.length)continue
  affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
  ask(start,'Which prerequisite should be resolved first to break the circular dependency involving '+start.toLowerCase()+'?',10,'Explicit task dependencies form a cycle; execution order needs confirmation.')
 }
 const blocked=new Set(),queue=[],causes=new Map()
 for(const [id,group] of byTask)if(group.some(f=>f.kind==='Unclear'||f.kind==='Excluded')||!group.some(f=>f.kind==='Required')&&!explicitExisting.has(id)){blocked.add(id);queue.push(id)}
 // An explicitly existing prerequisite is available unless it is also
 // excluded, held or contradicted by separate evidence.
 for(const id of gatedTasks)if(!blocked.has(id)){blocked.add(id);queue.push(id)}
 for(let cursor=0;cursor<queue.length;cursor++){
  const prerequisite=queue[cursor]
  for(const task of dependents.get(prerequisite)||[]){
   const affected=(byTask.get(task)||[]).filter(f=>f.kind==='Required')
   const edge=edgeEvidence.get(task+'\u0000'+prerequisite)
   if(edge&&!dependencyFacts.some(d=>d.task===task&&d.at===edge.at))dependencyFacts.push({task,prerequisite:edge.quote,at:edge.at})
   affected.forEach(f=>{f.kind='Unclear';f.dependency=true})
   causes.set(task,prerequisite)
   const path=[task,prerequisite],evidence=[edgeEvidence.get(task+'\u0000'+prerequisite)]
   while(causes.has(path[path.length-1])&&!path.includes(causes.get(path[path.length-1]))){
    const from=path[path.length-1],to=causes.get(from)
    path.push(to);evidence.push(edgeEvidence.get(from+'\u0000'+to))
   }
   inference.push({rule:'blocked prerequisite',task,path,evidence:evidence.filter(Boolean)})
   if(!cycleNodes.has(task)&&(!questions.has(task)||questions.get(task).w<10)){
    const excluded=byTask.get(prerequisite)?.some(f=>f.kind==='Excluded')
    const prompt=excluded?'Can existing '+prerequisite.toLowerCase()+' support '+task.toLowerCase()+' without adding excluded work, or should the dependency change?':'Can '+task.toLowerCase()+' proceed before '+prerequisite.toLowerCase()+' is resolved?'
    ask(task,prompt,10,'An explicit task dependency has an unresolved prerequisite.')
   }
   if(!blocked.has(task)){blocked.add(task);queue.push(task)}
  }
 }
 // Explain downstream impact using only explicitly stated dependency edges.
 const impact=[]
 for(const prerequisite of [...dependents.keys()].sort()){
  const visited=new Set([prerequisite]),pending=[{id:prerequisite,path:[prerequisite]}],affected=[]
  for(let cursor=0;cursor<pending.length;cursor++){
   const current=pending[cursor]
   for(const next of [...(dependents.get(current.id)||[])].sort()){
    if(visited.has(next))continue
    visited.add(next)
    const path=[...current.path,next]
    pending.push({id:next,path})
    const evidence=path.slice(1).map((task,i)=>edgeEvidence.get(task+'\u0000'+path[i]))
    affected.push({task:next,path,evidence})
   }
  }
  if(affected.length)impact.push({prerequisite,affected})
 }
 const tasks=[...new Set(facts.filter(f=>f.kind==='Required').map(f=>f.id))]
 const seenUnclear=new Set()
 for(const f of facts.filter(f=>f.kind==='Unclear')){
  const key=findingKey(f)
  const questionKey=f.id==='Quality'?key+' · '+f.quote.toLowerCase():f.id==='Review wording'?key+' · '+f.at:key
  if(questions.has(questionKey)||f.id==='Outbound email'&&f.conflict&&reminderOnlyEmailConflict||f.id==='Timing'||seenUnclear.has(f.quote)&&!f.held)continue
  seenUnclear.add(f.quote)
  if(f.held)ask(key,f.field&&f.id==='Contact fields'?'Should the form collect the '+f.field+'?':'Should “'+f.quote.slice(0,90)+'” be part of this release?',9,'You marked this item for confirmation.')
  else if(/^if (?:the )?.{1,40} approv(?:es?|ed)\b/i.test(f.quote))ask(key,'Who must approve “'+f.quote.slice(0,90)+'”, and where will that decision be recorded?',10,'This feature cannot be committed until approval is confirmed.')
  else if(/\bonce\s+/i.test(f.quote)&&onceApprovalSuffix.test(f.quote.slice(f.quote.search(/\bonce\s+/i)-1)))ask(key,'Has the required approval been granted for '+f.id.toLowerCase()+', or should this remain outside confirmed scope?',10,'The client made this feature conditional on an approval.')
  else if(restricted.test(f.quote))ask(key,'What is the exact scope or exception for “'+f.quote.slice(0,100)+'”?',9,'A restriction or release condition needs confirmation before work is committed.')
  else if(f.id==='Quality')ask(questionKey,'Can you share a reference or a measurable standard for “'+f.quote+'”?',5,'A subjective description is hard to test at delivery.')
  else if(f.id==='Check input')ask(key,'Which project requirements should we use for this request?',4,'The message contains instructions that need a human check.')
  else if(/\b(?:pending|subject to|awaiting)\s+(?:(?:client|budget|management|legal|security|stakeholder|final|written)\s+){0,3}(?:approval|sign[ -]?off|confirmation)\b/i.test(f.quote))ask(key,'Who must approve “'+f.quote.slice(0,90)+'”, and when is the decision due?',9,'This feature cannot be committed until its approval prerequisite is resolved.')
  else if(f.id==='Blog')ask(key,'Should the blog be included in this release or deferred?',7,'Publishing decisions depend on this choice.')
  else if(f.id==='Form destination'&&revokedRoute)continue
  else if(f.id==='Reminders'&&conflictChannel)continue
  else ask(questionKey,'Could you clarify “'+f.quote.slice(0,100)+'”'+(f.quote.length>100?' (excerpt)':'')+'?',6,'This wording cannot be treated as an agreed requirement.')
 }
 const scope=facts.filter(f=>f.kind==='Required'||f.kind==='Constraint').map(f=>f.quote).join(' ')
 if(!tasks.length&&!held.size&&!conflictChannel&&!gatedTasks.size&&!taskEdges.length)missing('Deliverable','What should be delivered, and who will use it?',9,'The request has no clear builder task yet.')
 if(explicitReportDelivery&&!present('Report recipient','Constraint'))missing('Report recipient','Who should receive the recurring report?',8,'A repeating delivery needs a confirmed recipient.')
 if((!explicitReportDelivery||tasks.some(id=>id!=='Report'))&&!facts.some(f=>['Timing','Launch date'].includes(f.id)&&f.kind!=='Excluded'))missing('Deadline',explicitReportDelivery?'What is the target project delivery date (separate from the report schedule)?':'What is the target delivery date?',6,'The delivery date affects the work schedule.')
 else if(present('Timing','Unclear')&&!questions.has('Timing'))ask('Timing','What exact delivery date should we plan for?',8,'The timing needs a calendar date or clarification.')
 const pages=siteBounds.find(f=>f.quantity.operator==='exact')
 // Page count and visitor actions are independent decisions. Exclusions are not features.
 if(active('Website')&&tasks.every(t=>['Website','Design','Report','Documentation'].includes(t))&&!present('Visitor goal','Constraint')){
  missing('Visitor actions','What should visitors be able to do on the site?',7,'The client has named a site without specifying a visitor task.')
 }
 const distinctPages=namesOnSite.size
 const singlePageSite=facts.some(f=>f.id==='Website'&&f.kind==='Required'&&/\b(?:landing page|home ?page)\b/i.test(clauseOf(f).quote))||pages?.quantity.value===1
 if(active('Website')&&(!distinctPages||pages&&distinctPages<pages.quantity.value)&&!singlePageSite&&!questions.has('Pages')){
  const optional=present('Blog','Unclear')&&!present('Blog','Required')&&!facts.some(f=>f.id==='Blog'&&(f.conflict||f.held))
  const count=pages?.quantity.value,remaining=count-distinctPages
  const prompt=count&&distinctPages?'Which '+remaining+' additional page'+(remaining===1?'':'s')+' should complete the '+count+'-page site':count?'Which '+count+' pages should the site include':optional?'Which pages should the website include':'How many pages do you need, and what should each cover'
  if(optional)questions.delete('Blog')
  missing('Page names',prompt+(optional?', and '+(count?'would the optional blog be one of them':'is the blog part of this release'):'')+'?',7,'The page list determines what the builder needs to deliver.')
 }
 if(active('File upload')&&!confirmed(/\b(?:max(?:imum)?|up to|limit(?:ed)? to)\s*\d+\s*(?:MB|GB|KB)\b/i))missing('Upload rules','What file types and size limits should uploads support?',6,'Upload validation depends on accepted file formats and size.')
 if(active('Password reset')&&!confirmed(/\b(?:reset link|reset code|OTP|one-time code)\b/i))missing('Reset method','How should a user verify ownership before resetting a password?',6,'Recovery requires an agreed verification method.')
 if(active('Cancellation')&&!confirmed(/\b(?:cancel|cancellation)\b.*\b(?:before|hours?|days?|refund)\b/i))missing('Cancellation rules','When may a user cancel and are there any restrictions?',6,'Cancellation rules determine when an action is permitted.')
 if(active('Contact form')){
  const fields=active('Contact fields'),hasRoute=present('Form destination','Constraint')
  if(!hasRoute)missing('Form routing',fields?'Where should form submissions go?':'Which fields should the form collect, and where should submissions go?',7,'The form needs a destination for each submission.')
  if(!fields){
   if(hasRoute)missing('Form fields','Which fields should the form collect?',6,'Required fields affect what data the form collects.')
   else gaps.push('Form fields')
  }
 }
 if(active('Payments')){
  const method=/\b(?:Stripe|PayPal|UPI|Razorpay)\b/i.test(scope)
  const confirmation=confirmed(/\b(?:payment|checkout)\s+confirm|confirmation goes|payment receipt/i)
  if(!method||!confirmation)missing('Payment flow',method?'How should payment confirmation be delivered?':confirmation?'Which payment method should customers use?':'How should payments be collected and confirmed?',6,'The provider and confirmation path affect checkout.')
 }
 if(active('Booking')){
  const times=present('Availability','Constraint'),person=present('Booking approval','Constraint')
  if(!times||!person)missing('Booking flow',times?'Who confirms a booking?':person?'Which time slots should be available?':'Which time slots are available, and who confirms a booking?',7,'A reservation needs an available slot and an approval rule.')
 }
 if(active('Reminders')&&!gaps.includes('Reminder channel')&&!facts.some(f=>f.id==='Reminders'&&f.kind==='Required'&&explicitReminderChannel.test(f.quote)))missing('Reminder channel','Which channel is allowed for reminders?',10,'A contact field does not give permission to send messages.')
 if(active('Dashboard')){
  const metric=decisions.some(c=>c.eligible&&/\b(?:dashboard|show|display|track|report|metrics?)\b/i.test(c.words)&&metrics.test(c.words)),data=present('Data source','Constraint')
  if(!metric||!data)missing('Dashboard data',metric?'Which data sources should the dashboard use?':data?'Which metrics should the dashboard display?':'Which metrics and data sources should the dashboard use?',7,'Metrics and source data define what can be shown.')
 }
 if(active('Login')&&!present('Access rules','Constraint'))missing('Access','Who can sign in and what can each role access?',5,'Access affects both workflows and permissions.')
 if(active('Blog')&&!confirmed(/\b(?:team|staff|admins?|editors?|we) (?:can |will )?publish\b/i))missing('Publishing','Who should be able to publish blog posts?',4,'Publishing permissions determine the editing workflow.')
 if(active('Data migration')&&!confirmed(/\bfrom .{1,50} to .+/i))missing('Migration','Which source and destination systems are involved, and what must be transferred?',7,'Migration depends on source and destination formats.')
 if(active('Data pipeline')&&!confirmed(/\bfrom .{1,50} (?:to|into) .+/i))missing('Pipeline','Which inputs, outputs and refresh schedule should the pipeline support?',7,'Data sources, destination and frequency shape the pipeline.')
 const hasReport=active('Report')
 const otherDesign=active('Design')
 // Scope each source independently. A dashboard's source is not evidence about a report.
 const competingSource=tasks.some(id=>['Dashboard','Data pipeline','Data migration'].includes(id))
 const reportSource=facts.some(f=>f.id==='Data source'&&f.kind==='Constraint'&&(
  /\breports?\b/i.test(f.quote)||(!competingSource&&!facts.some(other=>
   other.kind==='Required'&&['Website','App','Store'].includes(other.id)&&
   other.at>=f.at&&other.at<f.at+f.quote.length
  ))
 ))
 if(hasReport&&!reportSource)
  missing('Report data source','Which data source should the report use?',7,'Confirm the source data before building the report.')
 const contentApp=facts.some(f=>f.id==='App'&&f.kind==='Required'&&!/^(?:REST )?APIs?$/i.test(f.quote))
 if((otherDesign||contentApp||['Website','Store','Blog','Menu','Gallery'].some(active))&&!facts.some(f=>f.kind==='Owner'&&/\b(?:copy|text|content)\b/i.test(f.quote))){
  const partial=facts.some(f=>f.kind==='Owner'&&/\b(?:logos?|photos?|images?|assets?|graphics?|videos?)\b/i.test(f.quote))
  missing('Content owner',partial?'Who supplies the remaining content and assets?':'Who will provide the text, images and other content?',5,'Unassigned content can hold up delivery.')
 }
 if(tasks.length&&!present('Acceptance','Constraint'))missing('Acceptance','What must pass before you approve delivery?',5,'A shared definition of done avoids an open-ended handoff.')
 // Fail closed if a future extractor produces evidence that is not in the source.
 if(facts.some(f=>!Number.isInteger(f.at)||f.at<0||!f.quote||source.slice(f.at,f.at+f.quote.length)!==f.quote)){
  return {limited:true,facts:[],gaps:['Verify source evidence'],tasks:[],questions:[],choices:[]}
 }
 for(const key of new Set(facts.filter(f=>f.conflict).map(findingKey))){
  const group=facts.filter(f=>findingKey(f)===key&&f.conflict)
  const evidence=[...new Map(group.map(f=>{const c=clauseOf(f);return [c.at,{at:c.at,quote:c.quote}]})).values()]
  if(evidence.length<2||conflictPairs.some(c=>evidence.every(e=>c.evidence.some(x=>x.at===e.at&&x.quote===e.quote))))continue
  conflictPairs.push({type:key,evidence,affected:group.some(f=>!f.field)&&gatedTasks.has(group[0].id)?[group[0].id]:[],reason:'The extracted constraints need reconciliation.'})
 }
 const requestAction=facts.filter(f=>f.id==='Website'&&f.kind==='Required').map(f=>source.slice(Math.max(0,f.at-80),f.at+f.quote.length).split(/[.?!;\n]/).pop()).join('\n').match(/\b(redesign|revamp|rebuild)\s+(?:(?:a|an|the|my|our|existing|current|wordpress)\s+){0,4}(?:website|site)\b/i)?.[1]
 return {facts,gaps,tasks,choices,conflicts:conflictPairs,semanticGraph:semanticGraph(facts),inference,dependencies:dependencyFacts,graph:{edges:taskEdges,impact,cycleNodes:[...cycleNodes].sort(),blockedTasks:[...new Set([...taskEdges.map(e=>e.task),...taskEdges.map(e=>e.requires).filter(id=>byTask.get(id)?.some(f=>f.kind==='Unclear')),...gatedTasks])].filter(id=>blocked.has(id)).sort()},requestAction:requestAction?requestAction[0].toUpperCase()+requestAction.slice(1).toLowerCase():'',questions:[...new Map([...questions.values()].map(x=>[x.q,x])).values()].map(q=>({...q,downstreamImpact:impact.find(entry=>entry.prerequisite===q.id)?.affected.length||0})).sort((a,b)=>b.w-a.w||b.downstreamImpact-a.downstreamImpact)}
}
if(typeof module!=='undefined')module.exports=review
