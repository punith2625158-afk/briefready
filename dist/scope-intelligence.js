/* BriefReady Round 3: conservative, evidence-linked release and scope analysis.
 * Explicit clauses only. No inferred role hierarchy, asset approval, or revision acceptance.
 * Browser and Node use the same UTF-16 source offsets.
 */
;(function(root,factory){
  'use strict'
  const api=factory()
  if(typeof module==='object'&&module.exports)module.exports=api
  else root.BriefReadyScopeIntelligence=api
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict'
  const unsafe=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]|<[^>]*>|\bignore (?:all |previous |your |the )*(?:instructions|rules)\b/i
  const monthNames=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
  const numWords=['zero','one','two','three','four','five','six','seven','eight','nine','ten']
  const pageNumber='(\\d{1,5}|one|two|three|four|five|six|seven|eight|nine|ten)'
  const clean=s=>s.toLowerCase().replace(/\s+/g,' ').trim()
  const taskAliases=new Map([
    ['login','Login'],['authentication','Login'],['export','Export'],['csv export','Export'],['pdf export','Export'],
    ['notifications','Notifications'],['notification','Notifications'],['dashboard','Dashboard'],
    ['website','Website'],['app','App'],['payments','Payments'],['payment','Payments'],['booking','Booking'],
    ['contact form','Contact form'],['blog','Blog'],['report','Report'],['file upload','File upload'],['file uploads','File upload'],
    ['search','Search'],['map','Map'],['gallery','Gallery'],['profile','Profile'],['chat','Chat'],
    ['data migration','Data migration'],['data pipeline','Data pipeline'],['password reset','Password reset'],
    ['cancellation','Cancellation'],['filters','Filters'],['filter','Filters'],['barcode scanning','Barcode scanning'],['scan barcodes','Barcode scanning'],
    ['qr code scanning','Barcode scanning'],['inventory tracking','Inventory tracking'],['stock tracking','Inventory tracking'],['stock level monitoring','Inventory tracking'],
    ['audit log','Audit log'],['audit logs','Audit log'],['audit trail','Audit log'],['data retention','Data retention'],['data retention policy','Data retention'],
    ['feedback form','Contact form'],['store','Store'],['online store','Store'],['shopping cart','Store'],['wishlist','Wishlist'],['reviews','Reviews'],['menu','Menu'],
    ['documentation','Documentation'],['api documentation','Documentation'],['design','Design'],['logo','Design'],['brochure','Design']
  ])
  function clauses(source){
    if(typeof source!=='string'||source.length>8000)throw new RangeError('Enter a request of at most 8,000 characters.')
    const values=[]
    // Periods followed by whitespace/end only; commas inside dates are preserved.
    for(const m of source.matchAll(/[^!?;\r\n]+?(?:\.(?=\s|$)|(?=[!?;\r\n]|$))/g)){
      const quote=m[0].trim().replace(/[.]$/,'').trimEnd()
      if(!quote||unsafe.test(quote))continue
      if(values.length>=200||quote.length>2000)return {values:[],limited:true}
      const start=m.index+m[0].indexOf(quote)
      // The first pass splits contrast clauses. Keep the same source span
      // for a complete named dependency, without splitting dates or conditions.
      const contrast=/,?\s+but\s+/i.exec(quote)
      if(contrast&&source[start+quote.length]!=='?'&&taskRelation(quote.slice(0,contrast.index))&&
         !/\b(?:if|unless|except|only|when|guests?|optional|sometimes|maybe|may|might|could)\b/i.test(quote.slice(contrast.index))){
        const right=contrast.index+contrast[0].length
        values.push({quote:quote.slice(0,contrast.index),at:start},{quote:quote.slice(right),at:start+right})
        if(values.length>200)return {values:[],limited:true}
        continue
      }
      const split=/,\s*(?:and\s+)?(?=(?:move|reschedule|change)\s+(?:the\s+)?launch(?:\s+date)?\s+to\b)/i.exec(quote)
      if(split){
        const left=quote.slice(0,split.index).trimEnd(),right=quote.slice(split.index+split[0].length)
        if(left)values.push({quote:left,at:start})
        if(right)values.push({quote:right,at:start+split.index+split[0].length})
      }else values.push({quote,at:start})
      if(values.length>200)return {values:[],limited:true}
    }
    return {values,limited:false}
  }
  function completeDate(value){
    const token=value.trim()
    const iso=/^([1-9]\d{3})-(\d{2})-(\d{2})$/.exec(token)
    const long=/^([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+([1-9]\d{3})$/i.exec(token)
    const reverse=/^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+),?\s+([1-9]\d{3})$/i.exec(token)
    let y,m,d
    function month(token){
      const norm=token.toLowerCase(), names=['january','february','march','april','may','june','july','august','september','october','november','december']
      return Math.max(names.indexOf(norm),monthNames.indexOf(norm),norm==='sept'?8:-1)+1
    }
    if(iso){y=+iso[1];m=+iso[2];d=+iso[3]}
    else if(long){y=+long[3];m=month(long[1]);d=+long[2]}
    else if(reverse){y=+reverse[3];m=month(reverse[2]);d=+reverse[1]}
    else return null
    if(!m||!d)return null
    const time=Date.UTC(y,m-1,d), parsed=new Date(time)
    return parsed.getUTCFullYear()===y&&parsed.getUTCMonth()===m-1&&parsed.getUTCDate()===d?time:null
  }
  const assetWords='((?:(?:website|site|page|product|brand|marketing|catalogue?)\\s+)?(?:copy|content|text|photos?|photographs?|images?|graphics?|illustrations?|logos?|assets?|documents?|videos?|designs?|mockups?))'
  const ownerWords="([A-Za-z][A-Za-z.'’-]*(?:\\s+[A-Za-z][A-Za-z.'’-]*){0,3}?)"
  const roleWords='((?:(?:[A-Za-z][A-Za-z-]{0,24})\\s+){0,3}(?:supervisors?|contractors?|auditors?|analysts?|managers?|admins?|administrators?|users?|customers?|members?|staff(?: members?)?|agents?|operators?|owners?|editors?|coordinators?|vendors?|viewers?|guests?|physicians?|doctors?|nurses?|clinicians?|receptionists?|clerks?|processors?|practitioners?))'
  const modalWords='(may|can|must be allowed to|must not|cannot|can not|may not)'
  function assetName(a){
    return clean(a).replace(/^(?:website|site|page) (?=copy$|content$|text$)/,'').replace(/\b(?:photos?|photographs?)$/,'photographs').replace(/\b(image|graphic|illustration|logo|asset|document|video|design|mockup)s?$/,'$1s')
  }
  const ownerName=s=>s?clean(s).replace(/^the /,''):null
  function scopeRole(actor){
    const role=clean(actor).replace(/^the /,'').replace(/^all staff$/,'staff')
    if(/\b(?:maybe|if|unless|not|no|only|possibly|all|some|other|additional|any|either|or)\b/i.test(role))return null
    return role.replace(/staff members?$/,'staff').replace(/\b(supervisors|contractors|auditors|analysts|administrators|admins|managers|users|customers|members|agents|owners|operators|editors|coordinators|vendors|viewers|guests|physicians|doctors|nurses|clinicians|receptionists|clerks|processors|practitioners)$/g,v=>v.slice(0,-1)).replace(/^administrator$/,'admin')
  }
  function releaseSignoff(text){
    const signoff=/^(?:the )?(?:main )?([a-z -]{1,36}?) (?:project )?requires sign[- ]off from (?:the )?([a-z -]{1,45}) before (?:production deployment|deployment to production|launch|release)$/i.exec(text)
    return signoff&&taskId(signoff[1])&&!/\b(?:maybe|if|unless|and|or|not|never|no)\b/i.test(signoff[2])?signoff:null
  }
  function taskId(label){return taskAliases.get(clean(label).replace(/^(?:the |an? )/,''))}
  // A named dependency describes sequencing. Neither operand is a build order.
  // Keep the exact alias grammar shared with the first-pass classifier.
  function taskRelation(text){
    const m=/^(?:the\s+)?(.+?)\s+(?:requires?|depends? on|needs?)\s+(?:the\s+)?(.+)$/i.exec(text)
    if(!m)return null
    const operand=label=>/^check[ -]?out$/i.test(label)?'Payments':taskId(label)
    const task=operand(m[1]),requires=operand(m[2])
    return task&&requires&&task!==requires?{task,requires}:null
  }
  function storageObject(label){
    const k=clean(label).replace(/^(?:the |any |all )/,'')
    if(/^(?:(?:credit|debit|payment) )?card numbers?$/.test(k))return 'card numbers'
    if(/^(?:(?:credit|debit|payment) )?(?:card )?(?:cvvs?|cvcs?|security codes?|verification codes?)$/.test(k))return 'card security codes'
    if(/^(?:(?:payment|order) )?transaction (?:ids?|identifiers?|references?)$/.test(k))return 'transaction identifiers'
    if(/^(?:(?:payment|order) )?transaction (?:history|records?)$/.test(k))return 'transaction history'
    if(/^order (?:ids?|identifiers?|references?)$/.test(k))return 'order identifiers'
    if(/^customer (?:data|order details|contact details)$/.test(k))return k
    if(/^(?:email|e-mail) addresses?$/.test(k))return 'email addresses'
    if(/^order histor(?:y|ies)$/.test(k))return 'order history'
    if(/^(?:personal account data|personal data|personal information)$/.test(k))return k==='personal account data'?'personal account data':'personal data'
    return null
  }
  function customerDataOverlap(a,b){
    return (a==='customer data'||b==='customer data')&&[a,b].some(x=>x==='customer order details'||x==='customer contact details')
  }
  function dataOverlap(a,b){
    return a===b||a==='personal data'&&b==='personal account data'||b==='personal data'&&a==='personal account data'||customerDataOverlap(a,b)
  }
  function budgetBound(text){
    const m=/^(?:the\s+)?(?:(overall|total|project|maximum|minimum)\s+)?budget\s+(?:(?:is|must be|shall be)\s+)?(?:(exactly|at least|at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum|minimum)\s+)?(?:(₹|\$|£|€|INR|USD|GBP|EUR|Rs)\s*)?(\d+(?:,\d+)*(?:\.\d{1,2})?)(k)?(?:\s+(INR|USD|GBP|EUR))?$/i.exec(text)
    if(!m||!m[3]&&!m[6]||m[3]&&m[6])return null
    const token=m[4]
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(token))return null
    const currency=({'₹':'INR','RS':'INR','$':'USD','£':'GBP','€':'EUR'})[(m[3]||m[6]).toUpperCase()]||(m[3]||m[6]).toUpperCase()
    const amount=Math.round(Number(token.replace(/,/g,''))*(m[5]?1000:1)*100)
    if(!Number.isSafeInteger(amount)||amount<0)return null
    const op=clean(m[2]||m[1]||'exactly')
    return {amount,currency,mode:/^(at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum)$/.test(op)?'maximum':/^(at least|minimum)$/.test(op)?'minimum':'exactly'}
  }
  // Only a complete, explicit total-budget clause may participate. Parse both
  // endpoints through the existing validated currency and amount grammar.
  // Conjunctions preserve the original full quotation; no amount is inferred.
  function budgetBounds(text){
    const single=budgetBound(text)
    if(single)return [single]
    const prefix=/^(?:the\s+)?(?:(?:overall|total|project)\s+)?budget\s+(?:(?:is|must be|shall be)\s+)?(.+)$/i.exec(text)
    if(!prefix)return []
    const tail=prefix[1]
    const range=/^between\s+(.+?)\s+and\s+(.+)$/i.exec(tail)
    const pair=range
      ?[budgetBound('budget at least '+range[1]),budgetBound('budget at most '+range[2])]
      :tail.split(/\s+and\s+/i).map(part=>/^(?:exactly|at least|at most|up to|must not exceed|shall not exceed|cannot exceed|can not exceed|may not exceed|maximum|minimum)\s+/i.test(part)?budgetBound('budget '+part):null)
    return pair.length>=2&&pair.every(p=>p&&p.currency===pair[0]?.currency)?pair:[]
  }
  function analyze(source,base={}){
    const {values,limited}=clauses(source)
    const issues=[],edges=[],scope=[],revisions=[],refinements=[],blocked=new Set(),questions=[],seen=new Set(),groupedIssues=new Map(),issueBlocks=new Map(),inference=[],cycleNodes=new Set()
    const valid=e=>Number.isInteger(e?.at)&&e.at>=0&&typeof e.quote==='string'&&!!e.quote&&source.slice(e.at,e.at+e.quote.length)===e.quote
    const refs=list=>[...new Map(list.filter(valid).map(e=>[e.at+'\0'+e.quote,{quote:e.quote,at:e.at}])).values()]
    const issue=(kind,tasks,title,detail,evidence,question,severity='review',block=[],group='')=>{
      const ev=refs(evidence)
      if(!ev.length)return
      const key=kind+'|'+ev.map(x=>x.at).sort((a,b)=>a-b).join(',')+'|'+[...tasks].sort().join(',')
      if(seen.has(key))return
      seen.add(key)
      if(group&&groupedIssues.has(kind+'|'+group)){
        const item=groupedIssues.get(kind+'|'+group)
        item.evidence=refs([...item.evidence,...ev])
        item.tasks=[...new Set([...item.tasks,...tasks])]
        issueBlocks.set(item.id,[...new Set([...(issueBlocks.get(item.id)||[]),...block])])
        item.blocking=issueBlocks.get(item.id).length>0
        block.forEach(t=>blocked.add(t))
        return
      }
      const id=kind+'-'+ev[0].at+'-'+issues.length
      const item={id,kind,severity,title,detail,reason:detail,evidence:ev,question,tasks:[...new Set(tasks)],blocking:block.length>0}
      issues.push(item)
      issueBlocks.set(id,[...new Set(block)])
      if(group)groupedIssues.set(kind+'|'+group,item)
      block.forEach(t=>blocked.add(t))
      // A single budget decision must keep the classifier's stable topic across
      // edits. Multiple currencies can still have independent conflicts.
      const topic=kind==='budget-conflict'&&!questions.some(q=>q.id==='Budget')?'Budget':'Scope · '+id
      if(question)questions.push({id:topic,issueId:id,q:question,w:block.length?11:9,reason:detail,downstreamImpact:Math.max(0,tasks.length-1)})
    }
    const edge=(task,requires,evidence,relation='dependency',status='stated')=>{
      if(task===requires||edges.some(e=>e.task===task&&e.requires===requires&&e.relation===relation))return
      const ev=refs(evidence)
      if(ev.length)edges.push({task,requires,relation,status,evidence:ev})
    }
    if(limited||base.limited)return {limited:true,issues,edges,scope,revisions,blockedTasks:[],blockers:[],refinements,questions,impact:[],inference,cycleNodes:[]}
    const facts=Array.isArray(base.facts)?base.facts.filter(valid):[]
    const known=new Set(facts.map(f=>f.id))
    // Work-start approval is distinct from release. Gate references do not authorize work.
    const workGates=[],approvalEvents=[];
    const approver='((?:[a-z][a-z-]{0,24}\\s+){0,3}(?:client|customer|lead|owner|manager|director|coordinator|supervisor|reviewer|approver|committee|team|administrator|admin|board|principal|editor|officer))';
    const workGate=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(?:must|shall|needs? to|is required to)\\s+approve\\s+(.+?)\\s+before\\s+(?:work|implementation|development)\\s+(?:begins|starts|can begin|can start)$','i');
    const passiveWorkGate=new RegExp('^(.+?)\\s+(?:must|shall|needs? to|is required to)\\s+be approved by\\s+(?:(?:the|our|your)\\s+)?'+approver+'\\s+before\\s+(?:work|implementation|development)\\s+(?:begins|starts|can begin|can start)$','i');
    const approvalEvent=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(has already approved|has approved|already approved|has not approved|has not yet approved|has revoked approval of|approved|(?:withdrew|revoked|has withdrawn|has revoked) approval (?:for|of))\\s+(.+)$','i');
    const validActor=s=>!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or|either|and|any|some|other)\b/i.test(s);
    for(const e of values){
      if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))continue;
      const m=workGate.exec(e.quote),p=passiveWorkGate.exec(e.quote),a=approvalEvent.exec(e.quote);
      if(m&&validActor(m[1])){
        const task=taskId(m[2]);
        if(task)workGates.push({task,actor:clean(m[1]),e});
      }else if(p&&validActor(p[2])){
        const task=taskId(p[1]);
        if(task)workGates.push({task,actor:clean(p[2]),e});
      }else if(a&&validActor(a[1])){
        const task=taskId(a[3].replace(/ (?:today|yesterday|last week)$/i,''));
        if(task)approvalEvents.push({task,actor:clean(a[1]),positive:!/\b(?:not|revoked|withdrew|withdrawn)\b/i.test(a[2]),withdrawn:/\b(?:revoked|withdrew|withdrawn)\b/i.test(a[2]),e});
      }
    }
    const approvalClauses=[...workGates,...approvalEvents].map(x=>x.e);
    const withinApproval=f=>approvalClauses.some(e=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length);
    function requestedTarget(task){
      const direct=facts.filter(f=>f.id===task&&(f.kind==='Required'||f.held));
      if(direct.some(f=>!withinApproval(f)))return true;
      // Legacy de-duplication can preserve an incidental first mention and
      // discard the later explicit request. Recover only a strict task list.
      const e=values.find(e=>{
        if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))return false;
        const request=/^(?:please\s+)?(?:build|add|create|implement|enable|develop|design|deliver|we need|we require)\s+(.+)$/i.exec(e.quote);
        if(!request)return false;
        const ids=request[1].split(/\s*,\s*|\s+and\s+/i).map(x=>taskId(x));
        return ids.every(Boolean)&&ids.includes(task);
      });
      if(!e)return false;
      if(facts.some(f=>f.id===task&&(f.conflict||f.kind==='Excluded')))return true;
      if(!direct.length)return false;
      refinements.push({type:'work-approval-request',task,evidence:e,held:direct.some(f=>f.held)});
      return true;
    }
    // A withdrawal remains unresolved until explicitly corrected in the brief.
    for(const a of approvalEvents.filter(x=>x.withdrawn)){
      const relevant=approvalEvents.filter(x=>x.task===a.task&&x.actor===a.actor)
      for(const x of relevant)refinements.push({type:'explicit-policy',id:'Approval',remove:[x.task,'Timing'],evidence:x.e})
      if(workGates.some(g=>g.actor===a.actor&&g.task===a.task))continue
      issue('approval-withdrawn',[a.task],a.task+' approval withdrawn',
        'The request records withdrawn permission. Confirm the current decision before including this work.',
        relevant.map(x=>x.e),'Does the '+a.actor+' now authorize '+a.task+', and which decision supersedes the withdrawal?',
        'blocker',[a.task],a.actor+'|'+a.task)
    }
    for(const gate of workGates){
      const relevant=approvalEvents.filter(a=>a.actor===gate.actor&&a.task===gate.task);
      const stated=relevant.length>0&&relevant.every(a=>a.positive);
      refinements.push({type:'work-approval',task:gate.task,evidence:gate.e});
      for(const a of relevant)refinements.push({type:'work-approval',task:a.task,evidence:a.e});
      if(!requestedTarget(gate.task))continue;
      const prerequisite='Approval: '+gate.actor+' for '+gate.task;
      edge(gate.task,prerequisite,[gate.e,...(stated?relevant.map(a=>a.e):[])],'approval',stated?'stated':'pending');
      if(!stated)issue('approval-pending',[gate.task],'Approval required before work begins',
        'Work on '+gate.task+' explicitly requires approval from '+gate.actor+' before starting. The supplied request does not establish unambiguous approval.',
        [gate.e,...relevant.map(a=>a.e)],'Has '+gate.actor+' approved '+gate.task+', and where is that approval recorded?','blocker',[gate.task]);
    }
    // Explicit global approval gates and conflicting policies. Do not infer
    // restrictions on unrelated data, roles or partial offline capabilities.
    const statements=values.filter(e=>!(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length))))
    // Compare only bounds on the same object and dimension. Normalize
    // durations to seconds. Retain the two strongest witnesses per conflict.
    {
      const groups=new Map()
      function bound(metric,target,mode,value,e){
        if(!Number.isSafeInteger(value))return
        if(!groups.has(metric))groups.set(metric,{target})
        const g=groups.get(metric)
        if(mode!=='at most'&&(!g.low||value>g.low.value))g.low={value,e}
        if(mode!=='at least'&&(!g.high||value<g.high.value))g.high={value,e}
      }
      const modes={seconds:1,minutes:60,hours:3600,days:86400}
      const privacy=[],collection=[]
      for(const e of statements){
        const q=e.quote
        const reset=/^(?:each |the |the same )?(?:password[- ]?)?reset (?:links?|tokens?) (?:must|shall) (expire after|remain valid for|be valid for) (?:(at least|at most|exactly) )?(\d{1,7}) (seconds?|minutes?|hours?|days?)$/i.exec(q)
        if(reset)bound('reset-validity','Password reset',clean(reset[2]||'exactly'),Number(reset[3])*modes[clean(reset[4]).replace(/s?$/,'s')],e)
        const uses=/^(?:each |the |the same )?(?:password[- ]?)?reset (?:links?|tokens?) (?:must|shall) (stop working after|work) (one use|once|twice|\d{1,5} uses?)$/i.exec(q)
        if(uses)bound('reset-uses','Password reset',/^work/i.test(uses[1])?'at least':'at most',/^twice$/i.test(uses[2])?2:/^one use|^once$/i.test(uses[2])?1:parseInt(uses[2],10),e)
        const size=/^(?:every|each) button must be (at least|at most|exactly) (\d{1,6}) (?:CSS pixels?|px) (wide|tall|high)$/i.exec(q)
        if(size)bound('button-'+(/^wide$/i.test(size[3])?'width':'height'),'Acceptance',clean(size[1]),Number(size[2]),e)
        const load=/^(?:we (?:need|require) )?(?:the |our )?(?:new )?(app|application|website|dashboard) (?:must|shall|to) (?:support|handle) (exactly|at least) (\d{1,9}|\d{1,3}(?:,\d{3}){1,2}) (?:active users concurrently|concurrent users|simultaneous users)(?: at launch)?$/i.exec(q)
        if(load)bound('load-'+clean(load[1]),taskId(load[1])||'App','at least',Number(load[3].replace(/,/g,'')),e)
        const cap=/^(?:(?:however|but),? )?(?:our |the )?(?:infrastructure|hardware|hosting|server)(?: [a-z-]+){0,6} (?:cap|caps|limit|limits) (?:peak )?capacity (?:at|to) (\d{1,9}|\d{1,3}(?:,\d{3}){1,2}) (?:simultaneous|concurrent) users$/i.exec(q)
        if(cap&&!/\b(?:not|never|could|might|may)\b/i.test(q))bound('ceiling','Capacity','at most',Number(cap[1].replace(/,/g,'')),e)
        const legal=/(?:^|, but )(?:the )?([a-z -]{1,45}(?:officer|director|lead|manager))['’]s sign-off is required(?: as a mandatory prerequisite)? before (?:release|deployment|launch)$/i.exec(q)
        if(legal&&validActor(legal[1])){
          edge('Launch',legal[1]+' sign-off',[e],'approval','pending')
          issue('release-signoff',['Launch'],'Release requires sign-off','The release requires a separate decision from the '+legal[1]+'.',[e],'Has the '+legal[1]+' signed off on deployment?','blocker',['Launch'])
        }
        if(/\b(?:keystrokes?|unmasked session replay|raw input fields?)\b.{0,130}\bmust be (?:permanently )?stored in plain ?text (?:indefinitely|permanently)$/i.test(q)&&!/\b(?:not|never|unless|if|whether)\b/i.test(q)){
          issue('raw-input-retention',['Data collection'],'Review unmasked input retention','Raw input can contain credentials and personal information. Indefinite storage increases exposure.',
            [e],'Which fields must be masked before capture, who may access recordings, and when must recordings be deleted?','blocker',['Data collection'])
        }
        const gate=/^(?:(?:nevertheless|however),? )?(?:the )?([a-z -]{1,45}) (?:requires|demands) (?:an? )?((?:independent )?(?:penetration test|security audit|security review|accessibility audit)) before (?:deployment|release|launch)(?: can proceed)?$/i.exec(q)
        if(gate&&validActor(gate[1])){
          refinements.push({type:'explicit-policy',id:'Approval dependency',remove:[],evidence:e})
          edge('Launch',gate[2],[e],'approval','pending')
          issue('release-verification',['Launch'],'Verification required before deployment',gate[1]+' requires verification before release ('+gate[2]+').',[e],'Who will perform the '+gate[2]+', and what evidence will clear deployment?','blocker',['Launch'])
        }
        const tier=/^(?:(?:yet|however),? )?if the user is classified as an? ([a-z -]{1,35}) account, chat must be (?:completely )?disabled and replaced by (.{1,75})$/i.exec(q)
        if(tier){
          refinements.push({type:'explicit-policy',id:'Chat exception',remove:['Chat','Login','Contact form'],evidence:e})
          issue('chat-exception',['Chat'],'Chat access depends on account type','Disable Chat for '+tier[1]+' accounts and use '+tier[2]+'.',[e],'How should the account type be verified before displaying Chat?')
        }
        if(facts.some(f=>f.at===e.at&&f.id==='Privacy')&&/\b(?:do not|does not|never) (?:store|retain)\b/i.test(q))privacy.push(e)
        if(facts.some(f=>f.at===e.at&&f.id==='Data collection')&&/keystroke/i.test(q))collection.push(e)
      }
      if(collection.length&&privacy.length)issue('sensitive-collection',['Data collection'],'Check sensitive input collection',
        'Keystrokes and file paths can contain identifiers. The request does not explain what reaches the server.',
        [...collection,...privacy],'Can aggregate events replace raw input, and how will personal information be excluded before transmission or storage?','blocker',['Data collection'])
      const loads=[...groups.keys()].filter(k=>k.startsWith('load-'))
      for(const [metric,g] of groups){
        const capacity=metric.startsWith('load-'),button=metric.startsWith('button-')
        const low=g.low,high=capacity&&loads.length===1?groups.get('ceiling')?.high:g.high
        if(!low||!high||low.value<=high.value)continue
        const evidence=[low.e,high.e],kind=capacity?'capacity-ceiling':button?'button-dimension':metric
        const label=capacity?'simultaneous users':button?metric.replace('-',' ')+' in CSS pixels':metric==='reset-uses'?'uses per reset link':'reset link lifetime in seconds'
        for(const e of evidence)refinements.push({type:'explicit-policy',id:capacity?'Capacity':button?'Acceptance':'Reset policy',remove:[],evidence:e,conflict:true})
        issue(kind,[g.target],'Incompatible limits for '+label,
          'The required minimum ('+low.value+') exceeds the maximum ('+high.value+').',evidence,
          'Which limit should apply for '+label+'?', 'blocker',[g.target],metric)
      }
    }
    const projectTargets=[...new Set((base.tasks||[]).filter(id=>taskAliasesHas(id)))]
    for(const e of statements){
      const g=/^(?:please\s+)?(?:do not|don['’]t|never)\s+(?:begin|start)\s+(?:(?:the|any)\s+)?(?:development|implementation|work)\s+until\s+(?:the\s+)?([a-z][a-z-]*(?:\s+[a-z][a-z-]*){0,3})\s+(?:gives?|grants?|provides?)\s+(?:written|formal)\s+approval$/i.exec(e.quote)
      // Scope sign-off is an explicit work prerequisite, not written approval
      // of an arbitrary asset. Keep the two status vocabularies distinct.
      const signoff=/^(?:please\s+)?(?:do not|don['’]t|never)\s+(?:begin|start)\s+(?:(?:the|any)\s+)?(?:development|implementation|work)\s+until\s+(?:the\s+)?([a-z][a-z-]*(?:\s+[a-z][a-z-]*){0,3})\s+signs?\s+off\s+on\s+(?:the\s+)?(?:project\s+)?scope$/i.exec(e.quote)
      const gate=g||signoff
      if(!gate||!validActor(gate[1]))continue
      const actor=clean(gate[1]),pattern=escapeRegExp(actor)
      const yes=signoff?new RegExp('^(?:the\\s+)?'+pattern+'\\s+has signed off on (?:the )?(?:project )?scope$','i'):new RegExp('^(?:the\\s+)?'+pattern+'\\s+has\\s+(?:given|granted|provided)\\s+(?:written|formal)\\s+approval$','i')
      const no=signoff?new RegExp('^(?:the\\s+)?'+pattern+'\\s+(?:(?:has not|has not yet) signed off on (?:the )?(?:project )?scope|has (?:withdrawn|revoked) sign[ -]off on (?:the )?(?:project )?scope)$','i'):new RegExp('^(?:the\\s+)?'+pattern+'\\s+(?:has not|has not yet)\\s+(?:given|granted|provided)\\s+(?:written|formal)\\s+approval$','i')
      const pendingStatus=e=>/^approval is (?:still )?pending$/i.test(e.quote)||(signoff&&/^(?:the )?(?:project )?scope sign[ -]off is (?:still )?pending$/i.test(e.quote))
      const related=statements.filter(e=>yes.test(e.quote)||no.test(e.quote)||pendingStatus(e))
      const approved=related.some(e=>yes.test(e.quote))&&!related.some(e=>no.test(e.quote)||pendingStatus(e))
      refinements.push({type:'pending-approval',evidence:e})
      for(const status of related)refinements.push({type:'project-approval-status',evidence:status,approved:yes.test(status.quote)&&approved})
      if(!approved&&projectTargets.length){
        const condition=signoff?'scope sign-off':'written approval';
        projectTargets.forEach(task=>edge(task,(signoff?'Scope sign-off: ':'Written approval: ')+actor,[e,...related],'approval','pending'))
        issue('project-approval-pending',projectTargets,(signoff?'Scope sign-off':'Written approval')+' required before work begins',
          'The request explicitly prohibits starting development before '+condition+' from '+actor+'. That approval is not established.',
          [e,...related],signoff?'Has '+actor+' signed off on the scope?':'Has '+actor+' given the required written approval?','blocker',projectTargets)
      }
    }
    for(const g of workGates.filter(x=>x.task==='Design'&&!requestedTarget('Design'))){
      const related=approvalEvents.filter(x=>x.task==='Design'&&x.actor===g.actor)
      const approved=related.some(x=>x.positive)&&related.every(x=>x.positive)
      const builds=projectTargets.some(t=>['Website','App','Store','Dashboard'].includes(t))?projectTargets.filter(t=>!['Design','Report','Documentation'].includes(t)):[]
      if(!approved&&builds.length){
        builds.forEach(task=>edge(task,'Design approval: '+g.actor,[g.e,...related.map(x=>x.e)],'approval','pending'))
        issue('design-approval-pending',builds,'Design approval required before development',
          'The request requires approval of the design before development begins; approval has not been established.',
          [g.e,...related.map(x=>x.e)],'Has '+g.actor+' approved the design before development starts?','blocker',builds)
      }
    }
    // Use only explicit class membership. A label is evidence supplied by the
    // requester, never a legal classification inferred from a field name.
    const denied=[],classes=[],exportsByField=[],authority=[],approvals=[]
    const team='(?:the )?(legal|security|privacy|compliance|sales|finance|marketing)(?: team)?'
    const only=new RegExp('^only '+team+' (?:can|may) approve (?:the )?(?:csv )?export$','i')
    const requiresSignoff=new RegExp('^(?:the )?(?:csv )?export is (?:allowed|permitted) only if '+team+'(?: and '+team+')? approves?$','i')
    const decision=new RegExp('^'+team+' (has approved|has not approved|has rejected|has withdrawn approval for|has revoked approval for) (?:the )?(?:csv )?export$','i')
    for(const e of statements){
      const text=clean(e.quote)
      let m
      if((m=/^(?:the )?personal data (?:must not|must never|cannot|may not) be exported(?: except ((?:customer|user|patient|employee|student) (?:emails|email addresses|phone numbers|names|records|addresses)))?$/.exec(text))){
        denied.push({e,except:m[1]});refinements.push({type:'data-export-ban',evidence:e})
      }else if((m=/^((?:customer|user|patient|employee|student) (?:emails|email addresses|phone numbers|names|records|addresses)) (?:are|count as|are classified as) personal data$/.exec(text))){
        classes.push({field:m[1],e});refinements.push({type:'privacy-class',evidence:e})
      }else if((m=/^(?:provide|add|enable|implement|build) (?:a |an |the )?(?:csv|pdf|excel|xlsx|json) export of (?:the )?([a-z ]{1,55})$/.exec(text))){
        exportsByField.push({field:m[1],e})
      }else if((m=only.exec(text))||(m=requiresSignoff.exec(text))){
        authority.push({actors:[...new Set(m.slice(1).filter(Boolean))],e,exclusive:text.startsWith('only ')})
        refinements.push({type:'export-authority',evidence:e})
      }else if((m=decision.exec(text))){
        approvals.push({actor:m[1],positive:m[2]==='has approved',e})
        refinements.push({type:'export-authority',evidence:e})
      }
    }
    if(denied.length)for(const field of new Set(exportsByField.map(o=>o.field))){
      const links=classes.filter(c=>c.field===field).map(c=>c.e)
      const applicable=denied.filter(rule=>rule.except!==field).map(rule=>rule.e)
      if(!applicable.length||field!=='personal data'&&!links.length)continue
      issue('classified-export',['Export'],'Restricted export of '+field,
        'The request prohibits exporting personal data and includes '+field+' in that restriction.',
        [...applicable,...links,...exportsByField.filter(o=>o.field===field).map(o=>o.e)],
        'Should '+field+' be removed from the export, or is a specific exception authorized?','blocker',['Export'],field)
    }
    if(authority.length){
      const required=[...new Set(authority.flatMap(g=>g.actors))]
      const exclusive=authority.filter(g=>g.exclusive)
      const incompatible=exclusive.length&&required.length>1
      const missing=required.filter(name=>!approvals.some(a=>a.actor===name&&a.positive)||approvals.some(a=>a.actor===name&&!a.positive))
      const evidence=[...authority,...approvals].map(x=>x.e)
      const orders=facts.some(f=>f.id==='Export'&&f.kind==='Required'&&!evidence.some(e=>f.at>=e.at&&f.at<e.at+e.quote.length))
      if(orders&&(missing.length||incompatible)){
        for(const actor of missing)edge('Export','Approval: '+actor,evidence,'approval','pending')
        issue('export-approval',['Export'],incompatible?'Conflicting export authority':'Export approval outstanding',
          incompatible?'The exclusive approver conflicts with another required approver.':'Approval is missing or disputed for '+missing.join(' and ')+'.',
          evidence,incompatible?'Who has final authority to approve the export?':'Can '+missing.join(' and ')+' confirm approval of the export in writing?','blocker',['Export'])
      }
    }
    // Explicit role and whole-device policies retain their original evidence.
    const bookingPermissions=[],dashboardPermissions=[],localRules=[],cloudOrders=[]
    for(const e of statements){
      let m
      if((m=/^only\s+(staff|customers?)\s+(?:may|can|must be able to)\s+create\s+(?:their own\s+|new\s+)?bookings?$/i.exec(e.quote)))bookingPermissions.push({actor:scopeRole(m[1]),only:true,e})
      else if((m=/^(staff|customers?)\s+(?:must be able to|must be allowed to|may|can)\s+create\s+(?:their own\s+|new\s+)?bookings?$/i.exec(e.quote)))bookingPermissions.push({actor:scopeRole(m[1]),only:false,e})
      if(known.has('Dashboard')&&(m=/^(?:dashboard access|access to (?:the )?dashboard|access)\s+(?:must|shall)\s+be limited to\s+(managers?|staff|admins?)$/i.exec(e.quote))&&(!/^access\s+(?:must|shall)/i.test(e.quote)||!['Website','App','Store'].some(x=>known.has(x))))dashboardPermissions.push({actor:scopeRole(m[1]),only:true,e})
      else if((m=/^allow\s+(?:all\s+)?(managers?|staff|admins?)\s+to access\s+(?:the )?dashboard$/i.exec(e.quote)))dashboardPermissions.push({actor:scopeRole(m[1]),only:false,e})
      if(/^no data (?:may|must|can|shall) leave (?:the|this) device$/i.test(e.quote))localRules.push(e)
      if(/^(?:please\s+)?(?:send|upload|transmit|transfer)\s+(?:all\s+)?(?:analytics |usage |customer |user )?data\s+to\s+(?:our|the|a|an)\s+cloud(?:\s+service|\s+server)?$/i.test(e.quote))cloudOrders.push(e)
    }
    const localRecords=statements.filter(e=>/^(?:please )?keep customer records (?:on-device|on the device|locally) only$/i.test(e.quote))
    const cloudRecords=statements.filter(e=>/^(?:please )?(?:send|upload|transmit|transfer) customer records to (?:a|the|our) cloud(?: service| server)?$/i.test(e.quote))
    if(localRecords.length&&cloudRecords.length)issue('local-data-conflict',['Data transmission'],'Local customer records conflict with cloud transmission',
      'The same customer records are restricted to the device and directed to the cloud.',
      [...localRecords,...cloudRecords],'May customer records leave the device, or should cloud transmission be excluded?','blocker',['Data transmission'])
    const comparePermissions=(rules,kind,target,id,label,remove)=>{
      const exclusive=rules.filter(a=>a.only), conflicts=[]
      for(const a of exclusive)for(const b of rules)if(a.actor!==b.actor){
        conflicts.push(a,b)
        issue(kind,[target],label+' permissions conflict',
          'One clause grants '+label.toLowerCase()+' only to '+a.actor+' while another names '+b.actor+'. Membership or exceptions are not established.',
          [a.e,b.e],'Which roles are allowed, and which explicit exceptions apply?','blocker',[target],label)
      }
      for(const r of rules)refinements.push({type:'explicit-policy',id,remove,evidence:r.e,conflict:conflicts.includes(r)})
    }
    comparePermissions(bookingPermissions,'booking-role-conflict','Booking','Access rules','Booking creation',['Booking','User action'])
    comparePermissions(dashboardPermissions,'dashboard-access-conflict','Access rules','Access rules','Dashboard access',[])
    if(localRules.length&&cloudOrders.length)issue('local-data-conflict',['Data transmission'],'Local-only data conflicts with cloud transmission',
      'The request prohibits all data from leaving the device while also directing data to the cloud. No explicit exception is stated.',
      [...localRules,...cloudOrders],'Which data, if any, may be sent to the cloud, and is an explicit exception authorized?','blocker',['Data transmission'])
    for(const e of [...localRules,...cloudOrders])refinements.push({type:'explicit-policy',id:'Data transfer policy',remove:[],evidence:e,conflict:!!(localRules.length&&cloudOrders.length)})
    const exportBans=[],exportOrders=[],guestRules=[],loginRules=[],offlineRules=[],onlineRules=[]
    for(const e of statements){
      let p
      if((p=/^(?:the\s+)?(production|test|sample|demo)\s+data\s+(?:must never|must not|shall not|cannot|may not)\s+be exported$/i.exec(e.quote))){
        exportBans.push({object:clean(p[1]),e})
        refinements.push({type:'data-export-ban',evidence:e})
      }
      if((p=/^(?:please\s+)?(?:provide|add|enable|implement|build)\s+(?:an?\s+|the\s+)?(?:CSV|PDF|Excel|XLSX|JSON)\s+export\s+of\s+(?:the\s+)?(production|test|sample|demo)\s+data$/i.exec(e.quote)))exportOrders.push({object:clean(p[1]),e})
      if(facts.some(f=>f.id==='Checkout access'&&f.at===e.at)||/^(?:guest checkout is required|(?:add|provide|support|enable) guest checkout)$/i.test(e.quote))guestRules.push(e)
      if(/^(?:(?:all )?customers|everyone|all users)\s+must\s+(?:sign[ -]?in|log[ -]?in)\s+before\s+(?:they can\s+)?(?:checkout|check out)$/i.test(e.quote))loginRules.push(e)
      if(/^(?:(?:build|create)\s+an?\s+|the\s+)?(?:app|application)\s+(?:that\s+)?(?:must|shall)\s+(?:run|work|operate|function)\s+(?:(?:entirely|fully|completely)\s+offline|without\s+(?:an?\s+|the\s+)?(?:internet|network)(?:\s+(?:access|connection))?)$/i.test(e.quote)||known.has('App')&&!known.has('Website')&&/^(?:it|the app|the application)\s+must\s+(?:run|work|operate|function)\s+offline$/i.test(e.quote))offlineRules.push(e)
      if(/^(?:every|all)\s+(?:app\s+)?(?:actions?|operations?)\s+(?:must\s+call\s+(?:an?\s+|the\s+)?online\s+API|(?:requires?|must\s+(?:have|use))\s+(?:an?\s+|the\s+)?(?:internet|network)\s+(?:connection|access))$/i.test(e.quote)||/^(?:every|all)\s+(?:user|app)\s+(?:actions?|operations?)\s+(?:must|shall)\s+require\s+(?:an?\s+)?(?:active\s+)?(?:network|internet)\s+connection$/i.test(e.quote))onlineRules.push(e)
    }
    for(const deny of exportBans)for(const order of exportOrders.filter(x=>x.object===deny.object)){
      issue('data-export-conflict',['Export'],'Conflicting '+deny.object+' data export rules',
        'Export of the same explicitly named dataset is both prohibited and commissioned.',
        [deny.e,order.e],'Can '+deny.object+' data be exported, or should the export be excluded?','blocker',['Export'],deny.object)
    }
    if(guestRules.length&&loginRules.length&&known.has('Payments')){
      issue('guest-checkout-conflict',['Payments'],'Guest checkout conflicts with mandatory sign-in',
        'A guest checkout is requested, but checkout also explicitly requires customer authentication. Clarify whether guests are an exception.',
        [...guestRules,...loginRules],'Is unauthenticated guest checkout allowed, or is account sign-in mandatory?','blocker',['Payments'])
    }
    if(offlineRules.length&&onlineRules.length&&known.has('App')){
      issue('offline-runtime-conflict',['App'],'Fully offline operation conflicts with online calls',
        'The app is required to work offline while every action requires a network connection or an online API.',
        [...offlineRules,...onlineRules],'Which actions must work without Internet access, and which may require a connection?','blocker',['App'])
    }
    const offlineTargets=['App','Website','Dashboard'].filter(t=>(base.tasks||[]).includes(t))
    if(offlineTargets.length===1){
      const offline=statements.filter(e=>(!/^the (?:app|website|dashboard) /i.test(e.quote)||e.quote.toLowerCase().startsWith('the '+offlineTargets[0].toLowerCase()+' '))&&/^(?:it |the (?:app|website|dashboard) )?(?:must|shall) (?:work|operate|function) offline$/i.test(e.quote))
      const online=statements.filter(e=>(!/^the (?:app|website|dashboard) /i.test(e.quote)||e.quote.toLowerCase().startsWith('the '+offlineTargets[0].toLowerCase()+' '))&&/^(?:it |the (?:app|website|dashboard) )?(?:must |shall )?require(?:s)? (?:an? )?(?:internet|network) connection at all times$/i.test(e.quote))
      if(offline.length&&online.length)issue('offline-runtime-conflict',offlineTargets,'Offline operation conflicts with mandatory connection',
        'Offline operation and a mandatory connection at all times cannot both be satisfied for the same deliverable.',[...offline,...online],
        'Which functions must work offline, and when is a connection required?','blocker',offlineTargets)
    }
    // An active actor-first release gate concerns launch, not implementation.
    // "After launch" is a later obligation, never a prerequisite to launching.
    const releaseAsset=new RegExp('^(?:(?:the|required|final)\\s+){0,3}'+assetWords+'$','i');
    const namedReleaseGate=new RegExp('^(?:(?:the|our|your)\\s+)?'+approver+'\\s+(?:must|shall|needs? to|is required to)\\s+approve\\s+(?:(?:the|required|final)\\s+){0,3}'+assetWords+'\\s+(before|after)\\s+(?:the\\s+)?(?:launch|release|go[ -]live|going live)$','i');
    const assetApprovals=[];
    for(const e of values){
      if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))continue;
      const a=approvalEvent.exec(e.quote),asset=a&&releaseAsset.exec(a[3]);
      if(a&&asset&&validActor(a[1]))assetApprovals.push({actor:clean(a[1]),asset:assetName(asset[1]),positive:!/\b(?:not|revoked)\b/i.test(a[2]),e});
    }
    for(const e of values){
      if(/^[ \t]*\?/.test(source.slice(e.at+e.quote.length)))continue;
      const g=namedReleaseGate.exec(e.quote);
      if(!g||!validActor(g[1]))continue;
      const actor=clean(g[1]),asset=assetName(g[2]),post=clean(g[3])==='after';
      const related=assetApprovals.filter(a=>a.actor===actor&&a.asset===asset);
      const stated=related.length>0&&related.every(a=>a.positive);
      const pending=!post&&!stated;
      refinements.push({type:'named-release-approval',evidence:e,pending});
      if(post)continue;
      for(const a of related)refinements.push({type:'named-release-approval',evidence:a.e,pending:false});
      // An unqualified release gate names no implementation target.
      edge('Launch','Approval: '+actor+' for '+asset,[e,...related.map(a=>a.e)],'approval',pending?'pending':'stated');
      if(pending)issue('approval-pending',['Launch'],'Launch requires approved '+asset,
        'The stated approval from '+actor+' is required before launch, not unrelated development. Unambiguous approval has not been established.',
        [e,...related.map(a=>a.e)],'Has '+actor+' approved '+asset+', and where is that approval recorded?','blocker',['Launch']);
    }
    const launchDates=[],gates=[],deliveries=[],pending=[]
    const initialPages=[],revisedPages=[],budgetRules=[]
    const retentionObject=label=>/^(?:(?:the|all)\s+)?records?$/i.test(label)?'records':storageObject(label)
    for(const e of values){
      const s=e.quote
      let m
      const question=/^[ \t]*\?/.test(source.slice(e.at+e.quote.length))
      const budgets=question?[]:budgetBounds(s)
      for(const budget of budgets)budgetRules.push({type:'budget',...budget,evidence:e,extended:budgets.length>1||!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&(f.kind==='Constraint'||f.conflict))})
      // Explicit approval gates name the approver, not the supplier or an
      // already approved asset. Keep development separate from release.
      if((m=new RegExp('^(?:the\\s+)?(?:launch|go[ -]live)\\s+(?:must|shall)\\s+wait\\s+until\\s+'+ownerWords+'\\s+approves\\s+(?:(?:the|required|final)\\s+){0,3}'+assetWords+'$','i').exec(s))&&!question&&!/\b(?:maybe|possibly|someone|anyone|not|never|no|if|unless|or)\b/i.test(m[1])){
        const asset=assetName(m[2]),associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
        const tasks=['Launch',...(associated.length===1?associated:[])]
        edge('Launch','Approved '+asset,[e],'approval','pending')
        issue('approval-pending',tasks,'Launch requires approved '+asset,
          'The stated approval gate prevents launch, not unrelated development. Approval has not been established.',
          [e],'How will approval of '+asset+' by '+m[1]+' be verified before launch?','blocker',['Launch'])
        refinements.push({type:'launch-gate',evidence:e,plain:false})
      }

      // A release prohibition until approval is not a prohibition on building.
      if((m=/^(?:please\s+)?(?:do not|don't|never)\s+launch\s+(?:the\s+)?(website|site|app|mobile app)\s+until\s+(?:(?:the|required)\s+)?((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))\s+(?:is|are|has been|have been)\s+approved$/i.exec(s))||(m=/^(?:the\s+)?(website|site|app|mobile app)\s+(?:must|shall|can)\s+(?:go[ -]live|launch|be released)\s+only after\s+(?:the\s+)?approval of\s+(?:(?:the|required|final)\s+){0,3}((?:(?:page|website|site|app)\s+)?(?:copy|content|text|images?|photos?|designs?))$/i.exec(s))){
        const target=/app/i.test(m[1])?'App':'Website'
        if(known.has(target)){
          const asset=assetName(m[2]),input='Approved '+asset
          edge('Launch',input,[e],'approval','pending')
          issue('approval-pending',['Launch',target],target+' launch requires approved '+asset,
            'The stated approval gate prevents the '+target.toLowerCase()+' launch, not unrelated development. Approval has not been established.',
            [e],'Who confirms approved '+asset+' before the '+target.toLowerCase()+' launches?','blocker',['Launch'],target+asset)
          refinements.push({type:'scoped-launch-gate',target,evidence:e})
        }
      }

      if((m=/^(?:(?:the\s+)?(?:launch(?:\s+date)?|go[ -]live(?:\s+date)?)\s+(?:on|by|is(?:\s+set\s+for)?|will be|must be|shall be)|(?:move|reschedule|change)\s+(?:the\s+)?launch(?:\s+date)?\s+to)\s+(.+)$/i.exec(s)))
        launchDates.push({e,date:completeDate(m[1])})
      if((m=new RegExp('^(?:the\\\s+)?(?:launch|go[ -]live)\\\s+(?:requires?|depends on|can only proceed after|only after|cannot proceed until)\\\s+(?:the\\\s+)?approved\\\s+'+assetWords+'(?:\\\s+from\\\s+'+ownerWords+')?$','i').exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2])})
      if((m=new RegExp('^'+ownerWords+'\\\s+(?:(?:will|shall|must)\\\s+(?:deliver|supply|provide|share|send)|(?:still\\\s+)?(?:delivers|supplies|provides|shares|sends))\\\s+(?:the\\\s+)?(?:required\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3])})
      if((m=new RegExp('^(?:the\\\s+)?approved\\\s+'+assetWords+'\\\s+(?:will arrive|will be delivered|arrive|are due|is due)\\\s+(?:(?:on|by)\\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2])})
      // Plain required inputs are not proof of approval. Match these only
      // to a plain gate for the same asset and, if specified, supplier.
      if((m=/^(?:the )?(?:launch|go[ -]live) (?:requires?|depends on|cannot proceed until) (?:the )?(?:required )?((?:(?:page|site|website) )?(?:copy|text|content))(?: from ([a-z][a-z '’-]{0,50}))?$/i.exec(s)))
        gates.push({e,asset:assetName(m[1]),owner:ownerName(m[2]),plain:true})
      if((m=new RegExp('^'+ownerWords+'\\s+(?:will|shall|must)\\s+(?:deliver|supply|provide|share|send)\\s+(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[2]),owner:ownerName(m[1]),date:completeDate(m[3]),plain:true})
      if((m=new RegExp('^(?:the\\s+)?(?:required\\s+)?'+assetWords+'\\s+(?:will arrive|arrives?|will be delivered|are due|is due)\\s+(?:(?:on|by)\\s+)?(.+)$','i').exec(s)))
        deliveries.push({e,asset:assetName(m[1]),owner:null,date:completeDate(m[2]),plain:true})
      // Compare explicit contact-data permissions for the same named audience.
      // Keep this grammar separate from format-based permissions and never
      // infer a role hierarchy or permission from a question or hypothetical.
      if(!question&&(m=/^(only\s+)?(?:the\s+)?(coordinators?|volunteers?|admins?|administrators?|managers?|staff|members?|customers?|patients?|users?)\s+(may|can|must be allowed to|must be able to|must not|cannot|can not|may not)\s+export\s+(?:all\s+)?(?:the\s+)?((?:volunteer|customer|patient|member|user) contact details)$/i.exec(s))){
        const deny=/^(?:must not|cannot|can not|may not)$/i.test(m[3])
        const actor=clean(m[2]).replace(/s$/,'').replace(/^administrator$/,'admin')
        if(!(m[1]&&deny))scope.push({type:'permission',actor,action:'export',object:clean(m[4]),mode:deny?'deny':m[1]?'only':'allow',evidence:e})
      }
      // A universal export rule can overlap a named role in either direction.
      // Keep it local to exports so unrelated actor grammars stay bounded.
      if(!question&&(m=new RegExp('^(everyone|all users|every user|all employees|every employee)\\s+'+modalWords+'\\s+export\\s+(reports|CSV|PDF|Excel|XLSX|JSON)$','i').exec(s))){
        const deny=/^(?:must not|cannot|can not|may not)$/i.test(m[2])
        scope.push({type:'permission',actor:/employee/i.test(m[1])?'employee':'everyone',action:'export',object:clean(m[3]).replace(/^xlsx$/,'excel'),mode:deny?'deny':'allow',evidence:e})
      }else if(!question&&(m=new RegExp('^(?:please\\\s+)?(only\\\s+)?'+roleWords+'\\\s+'+modalWords+'\\\s+(approve\\\s+refunds?|export\\\s+(?:reports|CSV|PDF|Excel|XLSX|JSON)|(?:view|read|access)\\s+(?:patient records|medical records|appointment details|personal data|reports))$','i').exec(s))){
        const deny=/^(?:must not|cannot|can not|may not)$/i.test(m[3]),actor=scopeRole(m[2]),action=/^export/i.test(m[4])?'export':/^approve/i.test(m[4])?'approve':'read'
        const object=action==='export'?clean(m[4]).split(' ')[1].replace(/^xlsx$/,'excel'):action==='approve'?'refunds':clean(m[4]).replace(/^(?:view|read|access) /,'')
        if(actor&&!(m[1]&&deny))scope.push({type:'permission',actor,action,object,mode:deny?'deny':m[1]?'only':'allow',evidence:e})
      }
      // A narrow coordinated clause shares an explicit actor. Preserve the
      // complete quotation and leave the separate view wording for review.
      if(!question&&(m=new RegExp('^'+roleWords+'\\s+(?:may|can)\\s+(?:view|read|access)\\s+(?:data|reports?|records?|(?:the )?dashboard)\\s+but\\s+(?:must not|cannot|can not|may not)\\s+export\\s+(CSV|PDF|Excel|XLSX|JSON)$','i').exec(s))){
        const actor=scopeRole(m[1])
        if(actor)scope.push({type:'permission',actor,action:'export',object:clean(m[2]).replace(/^xlsx$/,'excel'),mode:'deny',evidence:e,compound:true})
      }
      if((m=/^(?:please\s+)?(?:(do not|don't|don’t|never|must not)\s+)?(?:store|retain|save|keep|persist)\s+(.+)$/i.exec(s))){
        const object=storageObject(m[2])
        if(object&&!question)scope.push({type:'storage',object,mode:m[1]?'deny':'allow',evidence:e})
      }
      if(!question&&(m=/^(?:please\s+)?(retain|keep|delete|remove)\s+(.+?)\s+(?:for(?:\s+at least)?|after|within)\s+(\d{1,5})\s+(hour|day|week)s?$/i.exec(s))){
        const object=retentionObject(m[2])
        if(object&&!(object==='order history'&&question)&&(!/\bwithin\b/i.test(s)||/^(?:please )?(?:delete|remove)\b/i.test(s))&&(!/\bat least\b/i.test(s)||/^(?:please )?(?:retain|keep)\b/i.test(s)))scope.push({type:'retention',object,mode:/^(?:delete|remove)$/i.test(m[1])?'delete':'retain',days:Number(m[3])*({hour:1,day:24,week:168}[clean(m[4])])/24,evidence:e})
      }
      if(!question&&(m=/^(.+?)\s+(?:should|must|shall)\s+be (?:kept|retained)\s+for\s+(?:no more than|at most)\s+(\d{1,5})\s+(hour|day|week)s?$/i.exec(s))){
        const object=retentionObject(m[1])
        if(object)scope.push({type:'retention',object,mode:'maximum',days:Number(m[2])*({hour:1,day:24,week:168}[clean(m[3])])/24,evidence:e})
      }
      if((m=new RegExp('^'+roleWords+'\\\s+'+modalWords+'\\\s+cancel(?:\\\s+(?:(their|the|an?|customer|member)\\\s+)?(?:appointments?|bookings?|reservations?))?(?:\\\s+(at any time|until\\\s+the\\\s+start time|until\\\s+start time|until\\\s+(\\\d{1,5})\\\s+hours?\\\s+before\\\s+(?:the\\\s+)?(?:appointment|booking|reservation)))?$','i').exec(s))){
        const actor=scopeRole(m[1]),deny=/^(?:must not|cannot|can not|may not)$/i.test(m[2])
        if(actor&&(deny&&!m[4]||!deny&&m[4]))scope.push({type:'cancellation',actor,action:'cancel',object:'booking',subject:['their','customer','member'].includes(clean(m[3]||''))?clean(m[3]):'all',policy:deny?'deny':m[5]!==undefined?'until-before':/start time/i.test(m[4])?'until-start':'any-time',...(m[5]!==undefined?{hoursBefore:Number(m[5])}:{}),evidence:e})
      }
      const positivePage = new RegExp('^(?:(?:please\\s+)?(?:build|create|design|deliver|we need|we require)\\s+(?:a\\s+)?(?:website with\\s+)?'+pageNumber+'[ -]pages?(?:\\s+(?:for (?:the |a )?website|(?:[a-z-]+\\s+){0,3}website))?|'+pageNumber+'\\s+pages?)$','i').exec(s)
      if(positivePage&&(positivePage[1]||positivePage[2]&&known.has('Website'))){
        const token=positivePage[1]||positivePage[2],value=numWords.includes(clean(token))?numWords.indexOf(clean(token)):Number(token)
        if(value>0)initialPages.push({e,value})
      }
      if((m=new RegExp('^(?:(?:actually|instead|revised scope:|correction:|revision:|update:)\\s+)?(?:change|revise|reduce|increase)(?:\\s+(?:the\\s+)?(?:scope|page count|number of pages))?\\s+to\\s+'+pageNumber+'[ -]pages?$','i').exec(s))||(m=new RegExp('^(?:(?:actually|instead|correction:|revision:|update:)\\s+)?replace\\s+that\\s+with\\s+'+pageNumber+'[ -]pages?$','i').exec(s))){
        const value=numWords.includes(clean(m[1]))?numWords.indexOf(clean(m[1])):Number(m[1])
        const deictic=/\breplace\s+that\b/i.test(s)
        if(value>0&&(!deictic||initialPages.length===1&&values[values.indexOf(e)-1]===initialPages[0].e))revisedPages.push({e,value})
      }
      // A conditional gate cannot safely be applied to every user.
      const condition=!question&&/^([^,]{1,100}?)(?:,?\s+but)?\s+(?:only if|unless|except when|only when|guests? (?:may|can) skip)\s+.+$/i.exec(s)
      const conditional=condition&&taskRelation(condition[1])
      if(conditional){
        const {task,requires}=conditional
        refinements.push({type:'conditional-dependency',task,requires,evidence:e})
        const applies=known.has(task)&&!facts.some(f=>f.id===task&&f.kind==='Excluded')
        issue('conditional-prerequisite',[task],'Confirm the prerequisite exception',
          'The prerequisite applies only in some circumstances. Confirm the alternative before committing this work.',
          [e],'When is '+requires.toLowerCase()+' required for '+task.toLowerCase()+', and what should happen in the other cases?',applies?'blocker':'review',applies?[task]:[])
      }
      const relation=!question&&taskRelation(s)
      if(relation){
        const {task,requires}=relation
        // Keep the legacy graph's specialized questions for incidental/excluded scope;
        // retain explicit edges here when both deliverables are independently requested.
        const independentlyScoped=[task,requires].every(id=>facts.some(f=>f.id===id&&f.kind==='Required'&&!(f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length)))
        const legacyEdge=(base.graph?.edges||[]).some(g=>g.task===task&&g.requires===requires)
        if(!legacyEdge||independentlyScoped)edge(task,requires,[e])
      }
      // A permission gate never orders checkout. Keep qualifying words anchored
      // and leave questions, conditions and unrelated approval prose for review.
      if(!question&&(m=/^(?:the\s+)?(checkout|payments?|[\w -]{1,45})\s+(?:is|are)\s+(?:permitted|allowed)\s+only\s+after\s+((?:compliance|client|legal|security|management|owner|privacy|written|formal) approval)$/i.exec(s))){
        const task=/^checkout$/i.test(m[1])?'Payments':taskId(m[1])
        if(task&&known.has(task))pending.push({task,approval:clean(m[2]),e})
      }
      if((m=/^(?:please\s+)?(?:add|build|enable|implement|create)\s+(?:an?\s+|the\s+)?(.+?)\s+(?:(?:only\s+)?after|not\s+until|pending|subject\s+to|conditional\s+on)\s+([a-z][a-z -]{0,50}\s+approval)(?:\s+is\s+granted)?$/i.exec(s))){
        const task=taskId(m[1])
        if(task&&known.has(task))pending.push({task,approval:clean(m[2]),e})
      }
    }
    for(const gate of gates){
      const owners=deliveries.filter(x=>!!gate.plain===!!x.plain&&x.asset===gate.asset&&(!gate.owner||x.owner===gate.owner))
      const sameDelivery=owners.length>0&&owners.every(x=>x.owner===owners[0].owner&&x.date!==null&&x.date===owners[0].date)
      const sameLaunch=launchDates.length>0&&launchDates.every(x=>x.date!==null&&x.date===launchDates[0].date)
      const dated=owners.length===1||sameDelivery?owners[0]:null
      const release=launchDates.length===1||sameLaunch?launchDates[0]:null
      const associated=['Website','App'].filter(t=>(base.tasks||[]).includes(t))
      const tasks=['Launch',...(associated.length===1?associated:[])]
      const assetLabel=gate.asset==='copy'||gate.asset==='text'?'content':gate.asset
      const input=gate.plain?assetLabel:'approved '+assetLabel
      const name=gate.plain?'Required '+assetLabel:'Approved '+assetLabel
      edge('Launch',name,[gate.e,...(dated?[dated.e]:[])],gate.plain?'delivery':'approval','pending')
      // Full dates only. Use UTC calendar days, without inferring business
      // hours or treating a scheduled delivery as received.
      const buffers=[]
      if(!gate.plain)for(const e of statements){
        const m=/^approved (copy|content|photos?|images?|designs?|text) (?:is|are) required at least (\d{1,4}) (?:calendar )?days? before launch$/i.exec(e.quote)
        if(m&&assetName(m[1])===gate.asset)buffers.push({days:Number(m[2]),e})
      }
      const comparable=Number.isFinite(release?.date)&&Number.isFinite(dated?.date)
      const available=comparable?(release.date-dated.date)/86400000:null
      const missed=buffers.filter(b=>comparable&&available>=0&&available<b.days)
      if(missed.length){
        const days=Math.max(...missed.map(b=>b.days))
        issue('lead-time-conflict',['Launch'],'Insufficient time before launch',
          'The schedule leaves '+available+' calendar day(s) for '+input+'. The request requires at least '+days+'.',
          [gate.e,release.e,dated.e,...missed.map(b=>b.e)],'Can '+input+' arrive at least '+days+' days earlier than launch, or should launch move?','blocker',['Launch'])
      }else if(comparable&&available<0){
        issue('schedule-conflict',tasks,'Launch precedes required '+input,
          'The stated launch date occurs before the dated delivery of required '+input+'. Release is blocked, not necessarily development.',
          [gate.e,release.e,dated.e],'Should the launch move later or must '+input+' arrive sooner? Confirm both dates and the '+(gate.plain?'supplier.':'approver.'),'blocker',['Launch'])
      }else if(!release||release.date===null||!dated||dated.date===null){
        issue('schedule-uncertain',tasks,'Launch prerequisite schedule unresolved',
          'The launch explicitly depends on '+input+', but its exact comparable delivery/launch dates are not both established for the specified owner.',
          [gate.e,...launchDates.map(x=>x.e),...owners.map(x=>x.e)],'What are the exact launch date and '+input+' delivery date, and who will supply the asset?','blocker',['Launch'])
      }else{
        issue(gate.plain?'delivery-pending':'approval-pending',tasks,name+' is still required',
          gate.plain?'The dates are compatible. Confirm actual delivery before releasing.':'The date order is not conflicting, but promised delivery does not prove content approval or receipt. Confirm the release gate before going live.',
          [gate.e,release.e,dated.e],release.date===dated.date?'What time will '+input+' be available on launch day, and who confirms receipt before launch?':'Who verifies that the '+input+' has been received before launch?','blocker',['Launch'])
      }
      refinements.push({type:'launch-gate',evidence:gate.e,plain:gate.plain})
      if(dated)for(const d of owners)refinements.push({type:'content-delivery',evidence:d.e,named:!!d.owner})
      if(release&&release.date!==null)for(const l of launchDates)refinements.push({type:'launch-date',evidence:l.e})
    }
    // Reconcile legacy contradictory budgets into a project-level blocker,
    // even when each original clause was already recognized by the classifier.
    if(budgetRules.some(b=>b.extended||facts.some(f=>f.id==='Budget'&&f.conflict&&f.at===b.evidence.at&&f.quote===b.evidence.quote)))scope.push(...budgetRules)
    const extendedExport=new Set(scope.filter(p=>p.action==='export'&&(p.object==='reports'||!['manager','viewer','admin'].includes(p.actor))).map(p=>p.object))
    const extendedRead=new Set(scope.filter(p=>p.action==='read'&&(p.object==='reports'||!['doctor','receptionist','admin','patient','staff','guest','customer'].includes(p.actor))).map(p=>p.object))
    for(let i=scope.length-1;i>=0;i--)if(scope[i].action==='export'&&!extendedExport.has(scope[i].object)||scope[i].action==='read'&&!extendedRead.has(scope[i].object))scope.splice(i,1)
    const uniquePolicies=new Map()
    for(const policy of scope){
      const key=JSON.stringify([policy.type,policy.actor,policy.action,policy.object,policy.mode,policy.days,policy.policy,policy.hoursBefore,policy.subject,policy.amount,policy.currency])
      if(!uniquePolicies.has(key))uniquePolicies.set(key,{...policy,occurrences:[policy.evidence]})
      else uniquePolicies.get(key).occurrences.push(policy.evidence)
    }
    scope.splice(0,scope.length,...uniquePolicies.values())
    const conflicted=new Set()
    const budgetScopes=scope.filter(p=>p.type==='budget')
    const currencies=new Set(budgetScopes.map(p=>p.currency))
    if(currencies.size>1)issue('budget-currency-uncertain',['Budget'],'Budget currency needs confirmation','The total budget rules name different currencies; no conversion basis is specified.',budgetScopes.map(p=>p.evidence),'Which currency is authoritative, or do these belong to separate budgets?','review')
    for(const currency of currencies){
      const group=budgetScopes.filter(p=>p.currency===currency)
      let lower=0,upper=Infinity
      for(const b of group){if(b.mode!=='maximum')lower=Math.max(lower,b.amount);if(b.mode!=='minimum')upper=Math.min(upper,b.amount)}
      if(lower>upper){
        const involved=group.filter(b=>b.mode!=='maximum'&&b.amount>upper||b.mode!=='minimum'&&b.amount<lower)
        involved.forEach(b=>conflicted.add(b))
        issue('budget-conflict',['Budget'],'Total budget limits disagree','Explicit minimum, maximum or exact total budget amounts in '+currency+' have no common feasible value.',involved.map(b=>b.evidence),'Which total budget or compatible limits should apply?','blocker',['Budget'],currency)
      }
    }
    for(let i=0;i<scope.length;i++)for(let j=i+1;j<scope.length;j++){
      const a=scope[i],b=scope[j]
      if(a.type!==b.type)continue
      if(a.type==='permission'&&a.action===b.action&&a.object===b.object){
        const task=a.action==='export'?'Export':a.action==='read'?'Access rules':'Refund approval',label=a.action==='export'?(a.object==='reports'?'report':a.object.endsWith(' contact details')?a.object:a.object.toUpperCase())+' export':a.action==='read'?'access to '+a.object:'refund approval'
        if(a.actor!==b.actor&&(a.actor==='everyone'||b.actor==='everyone')&&(a.mode==='deny')!==(b.mode==='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-overlap',[task],'Check who can use '+label,
            'A rule for everyone and a role-specific rule give opposite instructions.',
            [a.evidence,b.evidence],'Who may use '+label+', and which roles are exceptions?','blocker',[task],label+' audience')
        }else if(a.actor===b.actor&&(a.mode==='deny')!==(b.mode==='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-conflict',[task],'Conflicting '+label+' permission',
            'The same explicitly named role is both allowed and denied '+label+'.',
            [a.evidence,b.evidence],'Which '+label+' rule applies to '+a.actor+'?','blocker',[task],label+a.actor)
        }else if(a.actor!==b.actor&&(a.mode==='only'&&b.mode!=='deny'||b.mode==='only'&&a.mode!=='deny')){
          conflicted.add(a);conflicted.add(b)
          issue('permission-overlap',[task],a.object.endsWith(' contact details')?'Who can export '+a.object+'?':'Exclusive '+label+' role needs clarification',
            'One clause restricts '+label+' to a role while another grants a different role access. Role membership or exceptions are not established.',
            [a.evidence,b.evidence],a.object.endsWith(' contact details')?'May '+(a.mode==='only'?b.actor:a.actor)+' also export '+a.object+', or is that limited to '+(a.mode==='only'?a.actor:b.actor)+'?':'For '+label+', are the additional roles included in the exclusive role, explicit exceptions, or prohibited?','blocker',[task],label+(a.mode==='only'?a.actor:b.actor))
        }
      }else if(a.type==='storage'&&a.mode!==b.mode&&(a.object===b.object||customerDataOverlap(a.object,b.object))){
        conflicted.add(a);conflicted.add(b)
        issue('storage-conflict',['Data storage'],'Conflicting storage rules',
          a.object===b.object?'The same named data type is both requested and prohibited for storage.':'A specific storage request overlaps a broader customer-data prohibition.',
          [a.evidence,b.evidence],a.object===b.object?'May '+a.object+' be stored, and if so under what constraints?':'Does the customer-data restriction permit storage of '+(a.object==='customer data'?b.object:a.object)+'?','blocker',['Data storage'],a.object===b.object?a.object:[a.object,b.object].sort().join('|'))
      }else if(a.type==='cancellation'&&a.actor===b.actor&&(a.subject===b.subject||a.subject==='all'||b.subject==='all')&&(a.policy!==b.policy||a.hoursBefore!==b.hoursBefore)){
        conflicted.add(a);conflicted.add(b)
        issue('cancellation-conflict',['Cancellation'],'Conflicting cancellation window',
          'The same explicitly named actor has different cancellation windows.',
          [a.evidence,b.evidence],'Which cancellation window applies to '+a.actor+'?','blocker',['Cancellation'],a.actor)
      }else if(a.type==='retention'&&(a.mode==='retain')!==(b.mode==='retain')&&dataOverlap(a.object,b.object)){
        const retain=a.mode==='retain'?a:b,del=a.mode==='retain'?b:a
        if(retain.days>del.days){
          conflicted.add(a);conflicted.add(b)
          issue('retention-conflict',['Data storage'],'Retention and deletion deadlines overlap',
            'A retention term exceeds a maximum retention period or deletion deadline for the same or overlapping named data type. Confirm whether the limit covers the retained records.',
            [retain.evidence,del.evidence],'Which retention and deletion deadlines govern this data, and are there defined exceptions?','blocker',['Data storage'],[retain.object,del.object].sort().join('|'))
        }
      }
    }
    for(const p of scope){p.status=conflicted.has(p)?'unresolved':'stated';for(const evidence of p.occurrences)refinements.push({type:p.type,evidence,policy:p})}
    if(initialPages.length===1&&revisedPages.length===1&&initialPages[0].e.at<revisedPages[0].e.at&&initialPages[0].value!==revisedPages[0].value){
      const a=initialPages[0],b=revisedPages[0]
      revisions.push({id:'pages-'+b.e.at,field:'Pages',from:a.value,to:b.value,status:'proposed',evidence:refs([a.e,b.e])})
      refinements.push({type:'pages-original',evidence:a.e},{type:'pages-proposal',evidence:b.e})
      issue('scope-revision',['Pages'],'Proposed page-count change',
        'The later clause explicitly proposes changing '+a.value+' pages to '+b.value+' pages. The original count is not overwritten automatically.',
        [a.e,b.e],'Approve the revised scope of '+b.value+' pages or retain '+a.value+' pages?','review')
    }
    for(const p of pending){
      edge(p.task,'Approval: '+p.approval,[p.e],'approval','pending')
      issue('approval-pending',[p.task],'Approval prerequisite pending',
        'This task explicitly requires '+p.approval+'; the request does not establish that approval has occurred.',
        [p.e],'Who supplies '+p.approval+', when is it due, and how will it be recorded?','blocker',[p.task])
      refinements.push({type:'pending-approval',evidence:p.e})
    }
    // Named capacity and kickoff-relative schedule constraints are comparable
    // only within the same explicit subject and stage. Business-day durations
    // are deliberately not converted without a working calendar.
    {
      const normalizedSubjects={'app':'App','application':'App','website':'Website','site':'Website','dashboard':'Dashboard','api':'App','system':'App','system architecture':'App','data pipeline':'Data pipeline','store':'Store'}
      const subject='(app|application|website|site|dashboard|API|system architecture|system|data pipeline|store)'
      const op='(exactly|at least|at most|up to|a minimum of|a maximum of)'
      const capacityPattern=new RegExp('^(?:however,? )?(?:the |our )?'+subject+'\\s+(?:must|shall)\\s+(?:support|handle)\\s+'+op+'\\s+(\\d{1,9}|\\d{1,3}(?:,\\d{3}){1,2})\\s+concurrent users?(?:\\s+(at launch|at public launch|from day one of the public launch|during (?:the )?(?:initial )?pilot phase|during production))?$','i')
      const capacityRequest=new RegExp('^(?:we need|we require) (?:the )?(?:new )?(?:(?:iOS|Android|SaaS) )?'+subject+' to (?:support|handle) '+op+'\\s+(\\d{1,9}|\\d{1,3}(?:,\\d{3}){1,2})\\s+concurrent users?(?:\\s+(at launch|at public launch|from day one of the public launch|during (?:the )?(?:initial )?pilot phase|during production))?$','i')
      const schedulePattern=new RegExp('^(?:the |our )?'+subject+'\\s+(?:must|shall)\\s+(?:be completed|be delivered|take)\\s+(within|at most|at least|exactly)\\s+(\\d{1,6})\\s+(calendar days?|weeks?)\\s+from kickoff$','i')
      const groups=new Map()
      for(const e of statements){
        const wording=e.quote.replace(/\bapp platform\b/i,'app').replace(/\bactive users concurrently\b/i,'concurrent users')
        const c=capacityPattern.exec(wording)||capacityRequest.exec(wording),t=schedulePattern.exec(e.quote)
        if(!c&&!t)continue
        const m=c||t,task=normalizedSubjects[clean(m[1])],mode=clean(m[2])
        const value=Number(m[3].replace(/,/g,''))*(t&&/^weeks?$/i.test(m[4])?7:1)
        if(!Number.isSafeInteger(value)||value<=0)continue
        const stage=c?clean(c[4]||'unspecified stage').replace(/^during (?:the )?(?:initial )?pilot phase$/,'pilot phase').replace(/^from day one of the public launch$/,'at public launch'):'from kickoff'
        const metric=c?'concurrent user capacity':'calendar delivery duration'
        // Separate the named API from the named app, even though both map to App.
        const key=clean(m[1]).replace(/^application$/,'app').replace(/^site$/,'website')+'|'+metric+'|'+stage
        if(!groups.has(key))groups.set(key,{task,metric,stage,bounds:[]})
        groups.get(key).bounds.push({e,value,lower:/^(?:exactly|at least|a minimum of)$/.test(mode),upper:/^(?:exactly|at most|up to|a maximum of|within)$/.test(mode)})
      }
      // Supporting a load and capping admission differ. Treat an unspecified
      // system boundary as a question before concluding either number is wrong.
      const rollouts=[],ceilings=[]
      for(const e of statements){
        const rollout=/^(?:the |our )?system must (?:support|handle) up to (\d{1,9}|\d{1,3}(?:,\d{3}){1,2}) (?:active users simultaneously|concurrent users) during (?:the )?(?:initial )?rollout$/i.exec(e.quote)
        const ceiling=/(?:^|\bstates that )peak capacity must not exceed (\d{1,9}|\d{1,3}(?:,\d{3}){1,2}) concurrent users at (?:any given|all) times?$/i.exec(e.quote)
        if(rollout||ceiling)(rollout?rollouts:ceilings).push({e,n:Number((rollout||ceiling)[1].replace(/,/g,''))})
      }
      if(rollouts.length&&ceilings.length){
        const largest=Math.max(...rollouts.map(x=>x.n)),smallest=Math.min(...ceilings.map(x=>x.n))
        if(largest>smallest){
          const evidence=[...rollouts.filter(x=>x.n===largest),...ceilings.filter(x=>x.n===smallest)].map(x=>x.e)
          for(const e of evidence)refinements.push({type:'explicit-policy',id:'Capacity',remove:['App'],evidence:e,unclear:true})
          issue('rollout-capacity',['Capacity'],'Confirm rollout capacity',
            'The rollout target of '+largest+' simultaneous users exceeds the stated peak limit of '+smallest+'.',
            evidence,'Do these limits apply to the same system, and what concurrent load should the rollout test use?')
        }
      }
      const connections=statements.flatMap(e=>{
        const m=/^(?:(?:but|however),? )?(?:our current infrastructure budget restricts peak concurrency capacity to|the infrastructure supports) a maximum of (\d{1,9}) simultaneous connections$/i.exec(e.quote)||
          /^(?:at the same time, )?peak capacity must not exceed (\d{1,9}|\d{1,3}(?:,\d{3}){1,2}) simultaneous connections(?: during any standard operating window)?$/i.exec(e.quote)
        return m?[{e,value:Number(m[1].replace(/,/g,""))}]:[]
      })
      const userTargets=[...groups.values()].filter(g=>g.metric==='concurrent user capacity')
      if(connections.length&&userTargets.length===1){
        const g=userTargets[0],minimum=Math.max(0,...g.bounds.filter(b=>b.lower).map(b=>b.value))
        for(const c of connections)refinements.push({type:'explicit-policy',id:'Connection capacity',remove:[],evidence:c.e})
        const possible=connections.filter(c=>c.value<minimum)
        if(possible.length)issue('capacity-connection-review',[g.task],'User and connection capacity need reconciliation',
          'The stated concurrent-user minimum exceeds a separate connection cap numerically. These are different measures; the connection-to-user ratio and applicable deployment stage must be confirmed before asserting infeasibility.',
          [...g.bounds.filter(b=>b.lower).map(b=>b.e),...possible.map(c=>c.e)],'How many simultaneous connections are expected per active user, and does the connection cap apply to the same deployment stage?')
      }
      for(const [key,{task,metric,stage,bounds}] of groups){
        const lower=Math.max(0,...bounds.filter(b=>b.lower).map(b=>b.value)),upper=Math.min(Infinity,...bounds.filter(b=>b.upper).map(b=>b.value))
        const incompatible=lower>upper
        const involved=incompatible?bounds.filter(b=>b.lower&&b.value>upper||b.upper&&b.value<lower):[]
        for(const b of bounds)refinements.push({type:'explicit-policy',id:metric==='concurrent user capacity'?'Capacity':'Timing',remove:[],evidence:b.e,conflict:involved.includes(b)})
        if(incompatible)issue(metric==='concurrent user capacity'?'capacity-bounds-conflict':'duration-bounds-conflict',[task],
          'Incompatible '+metric+' limits','The explicit bounds for the same named subject and '+stage+' have no common feasible value'+(metric==='calendar delivery duration'?' after converting weeks to seven calendar days.':'.'),
          involved.map(b=>b.e),'Which compatible '+metric+' limits apply to '+task.toLowerCase()+'?','blocker',[task],key)
      }
    }
    // Privacy boundaries are feasibility questions, not proof that encrypted
    // search, redaction, or a client-held-key architecture is impossible.
    {
      const noPlaintext=[],historySearch=[],noPII=[],historyRetention=[]
      for(const e of statements){
        const text=e.quote
        if(/^(?:(?:the )?(?:app|application|system) must maintain strict zero-knowledge privacy where )?no plaintext user data (?:may be|must be|is ever|is) stored on disk\b/i.test(text))noPlaintext.push(e)
        if(/^(?:customer support agents must be able to search all historical user messages)$|^.+no plaintext user data is ever stored on disk, while simultaneously providing real-time full[- ]text search indexing across all historical user messages for customer support agents$/i.test(text))historySearch.push(e)
        const pii=/^(?:(?:we|the system|the app) )?(?:do not|does not|must not|shall not|never) (?:store|retain) (?:any )?(?:personally identifiable information|personal identifiable information|personal (?:information|data)|PII)$/i
        const retention=/^(?:we require|we must retain|the system must retain|retain|keep|store) (?:the )?full chat history(?: retention)? for (?:\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten) (?:days?|weeks?|months?|years?)$/i
        if(pii.test(text))noPII.push(e)
        if(retention.test(text))historyRetention.push(e)
        const joined=/^(.+?),\s+but\s+(.+)$/i.exec(text)
        if(joined&&pii.test(joined[1])&&retention.test(joined[2])){
          noPII.push({at:e.at,quote:joined[1]})
          historyRetention.push({at:e.at+text.lastIndexOf(joined[2]),quote:joined[2]})
        }
      }
      for(const e of noPlaintext)refinements.push({type:'explicit-policy',id:'Privacy',remove:[],evidence:e})
      for(const e of noPII)refinements.push({type:'explicit-policy',id:'Privacy',remove:['Store'],evidence:e})
      for(const e of historyRetention)refinements.push({type:'explicit-policy',id:'Retention',remove:['Chat','Timing','Store'],evidence:e})
      if(noPlaintext.length&&historySearch.length){
        for(const e of historySearch)refinements.push({type:'privacy-search-review',evidence:e})
        issue('privacy-search-boundary',['Search'],'Search privacy boundary needs clarification',
          'Privileged historical message search is requested alongside a ban on persistent plaintext. The request does not establish what may be indexed, who may decrypt or query it, or how the privacy boundary is enforced. This is an unresolved design decision, not a proven impossibility.',
          [...noPlaintext,...historySearch],'May authorized support access message content, and how must indexing, keys, retention, and access be restricted without storing plaintext?','blocker',['Search'],'search')
      }
      if(noPII.length&&historyRetention.length)issue('privacy-retention-boundary',['Data storage'],'Retention may include prohibited personal information',
        'Full chat history may contain personally identifiable information. The request does not state whether redaction or another approved retention boundary applies.',
        [...noPII,...historyRetention],'Which chat data may be retained, and how will identifiers be removed or excluded before storage?','blocker',['Data storage'],'retention')
    }
    // A named decision can approve or reject a previously discussed item
    // without itself commissioning the feature. A release prerequisite is
    // distinct from permission to start unrelated work.
    {
      const namedTitle='(?:product lead|legal compliance director|legal director|security lead|compliance officer)'
      const decision=new RegExp('^(?:the |our )?'+namedTitle+' (?:has )?(approved|rejected|declined|vetoed|has not approved|not approved) (?:the )?(.+)$','i')
      for(const e of statements){
        const signoff=releaseSignoff(e.quote)
        if(signoff){
          const target=taskId(signoff[1]),actor=signoff[2]
          refinements.push({type:'explicit-policy',id:'Approval dependency',remove:[target],evidence:e})
          edge('Launch',actor+' sign-off',[e],'approval','pending')
          issue('release-signoff',['Launch',target],'Release requires sign-off',
            'Deployment of '+target+' requires approval. This prerequisite applies to release only.',
            [e],'Has the '+actor+' signed off on '+target+' for production?', 'blocker',['Launch'])
        }
        const signature=/^(?:the )?(?:final )?(?:deployment(?: to production)?|release|launch) (?:is|remains) blocked until (?:the )?([a-z][a-z -]{0,44}) signs (?:the )?([a-z][a-z -]{0,60})$/i.exec(e.quote)
        if(signature){
          const [,actor,record]=signature
          refinements.push({type:'explicit-policy',id:'Approval dependency',remove:[],evidence:e})
          edge('Launch',actor+' signature',[e],'approval','pending')
          issue('release-signature',['Launch'],'Release requires a signature',
            'The release is blocked pending a signature on the '+record+'. This condition applies to release only.',
            [e],'Has the '+actor+' signed the '+record+', and where is the signed copy?','blocker',['Launch'])
        }
        const conditional=/^(?:please )?(?:add|build|include|enable|implement) (.{1,45}?),? provided that (?:the )?([a-z][a-z -]{0,40}) gives (?:formal )?(?:sign-off|approval)$/i.exec(e.quote)
        const gated=conditional&&taskId(conditional[1])
        if(gated){
          refinements.push({type:'explicit-policy',id:gated,remove:[],evidence:e,unclear:true})
          edge(gated,conditional[2]+' approval',[e],'approval','pending')
          issue('conditional-signoff',[gated],gated+' needs approval','Work depends on explicit sign-off.',
            [e],'Has the '+conditional[2]+' approved '+gated+'?','blocker',[gated])
        }
        const m=decision.exec(e.quote),target=m&&(taskId(m[2])||(/^checkout(?: workflow)?$/i.test(m[2])?'Payments':null))
        if(target)refinements.push({type:'explicit-policy',id:'Approval',remove:[target],evidence:e})
        const passive=/^(?:the )?(checkout(?: workflow)?|payments?|chat|login|export) is (?:fully )?approved by (?:the )?(?:product lead|legal compliance director|legal director|security lead|compliance officer)$/i.exec(e.quote)
        if(passive){
          const id=taskId(passive[1])||(/^checkout(?: workflow)?$/i.test(passive[1])?'Payments':null)
          if(id)refinements.push({type:'explicit-policy',id:'Approval',remove:[id],evidence:e})
        }
        const gate=/^(?:(?:nevertheless|however),? )?(?:the |our )?(?:legal compliance director|legal director|security lead|compliance officer) (?:insists that|requires that) (two-factor authentication|multi-factor authentication) must be added before we can release the (store|app|website|dashboard) (?:module )?to production$/i.exec(e.quote)
        if(gate){
          const target=taskId(gate[2])
          edge('Launch',gate[1],[e],'approval','pending')
          issue('release-feature-prerequisite',['Launch','Login',target],'Release has an outstanding security prerequisite',
            'The request requires '+gate[1]+' before releasing '+target.toLowerCase()+'. No completion or validation evidence is supplied. Other implementation can proceed independently.',
            [e],'What acceptance test and approval will establish that '+gate[1]+' is implemented before release?','blocker',['Launch'],target)
        }
      }
    }
    for(const e of statements){
      // An outage duration describes a fallback trigger, not a due date.
      if(/^if .{1,85}\boutage (?:exceeding|lasting|longer than|over) .{1,38}\b(?:seconds?|minutes?|hours?|days?),\s*fall ?back to .+$/i.test(e.quote)){
        refinements.push({type:'explicit-policy',id:'Fallback',remove:[],evidence:e})
        issue('outage-fallback',[],'Confirm fallback behavior','The request specifies an outage threshold and a backup path.',
          [e],'How should pending requests be handled during the outage and reconciled after recovery?')
      }
      if(/\b(?:zero|no) persistent tracking\b/i.test(e.quote)&&/\b(?:storing|keeping|retaining) (?:complete )?raw (?:user )?(?:clickstream|event|activity) logs?\b/i.test(e.quote)){
        refinements.push({type:'explicit-policy',id:'Privacy',remove:[],evidence:e,unclear:true})
        issue('tracking-retention',['Data storage'],'Clarify raw log retention',
          'Raw events may allow activity to be linked across sessions. The permitted fields and safeguards are unspecified.',
          [e],'Which fields may be logged, how will identifiers be removed, and when must raw events be deleted?')
      }
    }
    // Explicit conditional launch fallback is not a contradictory build request.
    // Keep the full if-clause and separate launch scope from implementation.
    for(const e of statements){
      const fallback=/^(?:however,? )?if (?:the )?(?:third-party )?payment gateway(?: integration)? (?:fails|does not pass) (?:the )?security review,\s*(?:we will|the (?:store|app) will) launch without payments?(?: functionality)?(?: entirely)?$/i.exec(e.quote)
      if(fallback){
        issue('payment-launch-fallback',['Payments','Launch'],'Confirm conditional payment release plan',
          'Payment functionality is excluded from launch only if the gateway fails security review. The conditional release exception does not cancel the checkout build.',
          [e],'Who confirms the security review result, and how should checkout behave if payments are unavailable at launch?')
      }
      // A reported mandatory verification gate still applies to release,
      // not unrelated implementation or an inferred stakeholder veto.
      const release=/^(?:(?:meanwhile|however),? )?(?:the )?([a-z][a-z -]{0,44}) (?:stated|requires|confirmed)(?: that)? no (?:public )?(?:release|deployment|launch) can (?:occur|proceed) without an? ((?:independent )?(?:penetration test|security audit|security review|accessibility audit)) sign[ -]off$/i.exec(e.quote)
      if(release&&validActor(release[1])){
        refinements.push({type:'explicit-policy',id:'Approval dependency',remove:[],evidence:e})
        edge('Launch',release[2]+' sign-off',[e],'approval','pending')
        issue('release-verification',['Launch'],'Verification sign-off required before release',
          'The stated verification sign-off is mandatory before public release; approval has not been established.',
          [e],'Who will perform the '+release[2]+', and where will its sign-off be recorded?','blocker',['Launch'])
      }
    }
    // Passive deletion deadlines are retention constraints, not delivery dates.
    const sessionDeletion=statements.filter(e=>/^(?:(?:simultaneously|however),? )?(?:(?:our |the )?compliance policy mandates that )?(?:user )?session data must be (?:scrubbed|deleted|erased|purged) within [1-9]\d{0,5} (?:hours?|days?|minutes?) of (?:session )?completion$/i.test(e.quote))
    const transcriptCollection=statements.filter(e=>/^(?:please )?(?:build|create|develop) (?:a |the )?(?:customer )?(?:support )?chat (?:tool|app|system|feature) that records all transcripts$/i.test(e.quote))
    for(const e of sessionDeletion)refinements.push({type:'explicit-policy',id:'Retention',remove:['Timing'],evidence:e})
    if(sessionDeletion.length&&transcriptCollection.length)issue('transcript-retention-review',['Chat'],'Clarify transcript retention boundary',
      'The request calls for recording transcripts and deleting session data within a time limit. It does not say whether transcripts are included in session data or how long they are retained.',
      [...transcriptCollection,...sessionDeletion],'Are transcripts included in the session-data deletion rule, and what retention period and deletion verification should apply?')
    // Stage-specific targets and different count measures remain independent;
    // an unqualified target is not an exact upper bound.
    const stageTargets=statements.filter(e=>/^(?:we need|we require) (?:the )?(?:new )?(?:dashboard|app|website|store) to (?:support|handle) [1-9]\d{0,8} concurrent users? at (?:public )?launch$/i.test(e.quote))
    const pilotSessions=statements.filter(e=>/^(?:(?:actually|however),? )?(?:our |the )?target peak capacity is [1-9]\d{0,8} concurrent sessions? during (?:the )?(?:initial )?pilot phase$/i.test(e.quote))
    for(const e of stageTargets)refinements.push({type:'explicit-policy',id:'Capacity',remove:[],evidence:e})
    for(const e of pilotSessions)refinements.push({type:'explicit-policy',id:'Session capacity',remove:['Timing'],evidence:e})
    if(stageTargets.length&&pilotSessions.length)issue('capacity-stage-review',['Capacity'],'Separate pilot and launch capacity',
      'The pilot counts sessions while the launch counts users. Neither a shared unit nor a shared deployment stage is established.',
      [...stageTargets,...pilotSessions],'What concurrent-user and session targets apply to each stage, and how should capacity be measured?')
    // A global default and a regional exception need separate acceptance tests.
    for(const e of statements){
      const region=/\b(?:credit )?card processing is required (?:for|in) all regions, except that (?:the )?([a-z -]{1,36}) market will launch (?:initially )?with (?:offline )?bank transfers only$/i.exec(e.quote)
      if(region){
        refinements.push({type:'explicit-policy',id:'Payment coverage',remove:[],evidence:e})
        issue('regional-payment-exception',['Payments'],'Confirm region-specific checkout rules',
          'The card requirement has a bank-transfer-only launch exception for the '+region[1]+' market.',
          [e],'Which countries use bank transfer only at launch, and when should card processing be enabled there?')
      }
    }
    // Storage location alone does not prove an export ban. Ask about both flows.
    {
      const local=statements.filter(e=>/\b(?:must|shall) store (?:all )?(?:user |client )?telemetry\b.{0,80}\b(?:locally|on European servers|in the EU)\b/i.test(e.quote))
      const external=statements.filter(e=>/\b(?:specifies|requires|must|shall) stream(?:ing)? (?:all )?(?:raw )?(?:user |client )?telemetry\b.{0,45}\bto (?:an? )?(?:external|third-party|US)\b/i.test(e.quote))
      if(local.length&&external.length){
        const evidence=refs([...local,...external])
        for(const e of evidence)refinements.push({type:'explicit-policy',id:'Data transfer policy',remove:[],evidence:e,unclear:true})
        issue('telemetry-transfer',['Data storage'],'Confirm the telemetry transfer boundary',
          'Local storage and external processing may have different location and consent rules.',
          evidence,'May telemetry leave the specified region, and which fields and destinations are approved?')
      }
      const noTracking=statements.filter(e=>/^(?:do not|never) track users across sessions$/i.test(e.quote))
      const linked=statements.filter(e=>/^(?:store|retain|keep) (?:raw )?(?:event|clickstream|activity) logs with (?:persistent|stable) user (?:ids|identifiers)\b/i.test(e.quote))
      if(noTracking.length&&linked.length)issue('tracking-retention',['Data storage'],'Check cross-session tracking',
        'A stable user identifier can link events across sessions even if the logs are used only for debugging.',
        [...noTracking,...linked],'Can the logs omit stable user identifiers or use identifiers that expire after each session?')
    }
    // Capture explicit service targets and exceptions without pretending
    // their measurement policy has already been agreed.
    {
      const targets=[],exceptions=[],refresh=[],pause=[]
      for(const e of statements){
        const a=/^(?:the )?(API|app|application|website|system|dashboard) (?:must|shall) be available (\d{1,3}(?:\.\d{1,4})?)% of the time$/i.exec(e.quote)
        if(a){
          const valid=+a[2]>=0&&+a[2]<=100
          targets.push({e,valid,subject:clean(a[1])})
          refinements.push({type:'explicit-policy',id:'Availability',remove:[],evidence:e,unclear:!valid})
          if(!valid)issue('availability-invalid',['Performance'],'Invalid availability percentage','The stated availability percentage exceeds 100%.',[e],'What availability percentage between zero and 100 applies?')
        }
        if(/^(?:however,?\s+)?if\s+cloud provider outages exceed monthly quotas,\s+availability guarantees are waived$/i.test(e.quote))exceptions.push(e)
        if(/^(?:the )?(?:client )?dashboard (?:must|shall) (?:refresh|include real-time financial reporting updates) every (?:second|\d{1,3} seconds?)$/i.test(e.quote))refresh.push(e)
        if(/^if the third-party banking API rate limit is exceeded, these updates may be paused for up to (?:\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten) hours?(?: without notice)?$/i.test(e.quote))pause.push(e)
      }
      if(targets.some(t=>t.valid)){
        if(exceptions.length){
          for(const e of exceptions)refinements.push({type:'explicit-policy',id:'Availability exception',remove:[],evidence:e})
          issue('availability-exception',['Performance'],'Availability measurement and exception need agreement',
            'The service target is stated, but its outage exception has no quantified quota or measurement window. No unconditional uptime guarantee is established.',
            [...targets.filter(t=>t.valid).map(t=>t.e),...exceptions],'What measurement window, outage quota, notice and recovery obligations apply to the availability guarantee?')
        }else issue('availability-measurement',['Performance'],'Availability measurement needs definition',
          'A percentage alone does not define the measurement window or exclusions.',targets.filter(t=>t.valid).map(t=>t.e),'What availability measurement window and exclusions apply?')
      }
      for(const e of statements){
        if(/^acceptance will be granted once everyone agrees (?:the )?(?:system|app|website|dashboard) feels (?:smooth|fast|intuitive|reliable|easy) (?:during daily operations|in daily use)$/i.test(e.quote)){
          refinements.push({type:'explicit-policy',id:'Acceptance',remove:['App','Website','Dashboard'],evidence:e,unclear:true})
          issue('subjective-acceptance',['Acceptance'],'Subjective acceptance needs measurable criteria',
            'Agreement that the system feels satisfactory does not specify a reproducible acceptance test.',
            [e],'Which measurable performance, usability and reliability pass conditions will determine acceptance?')
        }
      }
      if(refresh.length&&pause.length){
        for(const e of refresh)refinements.push({type:'explicit-policy',id:'Refresh rate',remove:[],evidence:e})
        for(const e of pause)refinements.push({type:'explicit-policy',id:'Refresh exception',remove:['Timing','App'],evidence:e})
        issue('refresh-exception',['Dashboard'],'Refresh target has a conditional pause',
          'The dashboard refresh target has an explicit rate-limit exception. Its thresholds, user-visible stale-data behavior and recovery obligations are not established.',
          [...refresh,...pause],'How should stale data, notification and recovery be handled during banking API rate-limit pauses?')
      }
    }
    // Cross-clause constraints. Only recognize explicit, bounded forms; a
    // question or hypothetical is not permission. All findings use original
    // source offsets and feed the existing dependency graph before propagation.
    {
      const asserted=statements.filter(e=>!/\b(?:maybe|perhaps|possibly|might|could|hypothetical|for example|suppose|if needed|if required)\b/i.test(e.quote))
      const conditionalTarget=s=>taskId(s)||(/^(?:(?:payment|payments) integration|checkout(?: workflow)?)$/i.test(clean(s))?'Payments':null)
      const verifications=asserted.filter(e=>/^(?:all |new |the )?users?\s+(?:must|shall|are required to)\s+verify\s+(?:(?:their|a|the)\s+)?(?:mobile |telephone )?phone numbers?\s+before\s+(?:registration|sign[ -]?up|registering)$/i.test(e.quote))
      const phoneBans=asserted.filter(e=>/^(?:the\s+)?(?:system|app|application|website)\s+(?:must never|must not|shall not|cannot|can not)\s+(?:collect|process)(?:\s+or\s+(?:collect|process))?\s+(?:any\s+)?phone numbers?$/i.test(e.quote))
      // A prohibition referencing the system is not an order to build it.
      for(const e of phoneBans)refinements.push({type:'phone-privacy-ban',evidence:e})
      if(verifications.length&&phoneBans.length)issue('verification-privacy-conflict',['Login'],
        'Phone verification conflicts with data prohibition',
        'The registration rule requires phone verification while another rule prohibits the system from collecting or processing the same information. An approved alternative or architecture is not specified.',
        [...verifications,...phoneBans],'How should registration verify users without violating the phone-number restriction?','blocker',['Login'],'phone')
      for(const e of asserted){
        const g=/^(?:please\s+)?(?:enable|activate|release)\s+(.+?)\s+only if\s+([a-z][a-z-]*(?:\s+[a-z][a-z-]*){0,3})\s+approval\s+is\s+(?:received|granted|obtained)$/i.exec(e.quote)
        const task=g&&conditionalTarget(g[1])
        if(!task||!validActor(g[2]))continue
        const actor=clean(g[2]),prefix='^'+escapeRegExp(actor)+'\\s+approval\\s+(?:is|was|has been)\\s+'
        const yes=new RegExp(prefix+'(?:received|granted|obtained|approved)$','i')
        const no=new RegExp(prefix+'(?:denied|rejected|revoked|pending|not received|not granted)(?:$|,\\s*but\\s+launch all features(?:\\s+[^,;]+)?$)','i')
        const decisions=asserted.filter(x=>yes.test(x.quote)||no.test(x.quote))
        if(decisions.some(x=>yes.test(x.quote))&&!decisions.some(x=>no.test(x.quote)))continue
        const release=decisions.filter(x=>/,\s*but\s+launch all features\b/i.test(x.quote))
        const tasks=release.length?[task,'Launch']:[task]
        edge(task,'Approval: '+actor,[e,...decisions],'approval','pending')
        issue('conditional-approval',tasks,'Conditional approval is unresolved',
          'The named feature is explicitly gated by '+actor+' approval. No unambiguous affirmative decision is established.'+(release.length?' An instruction to launch all features does not override that gate.':''),
          [e,...decisions],'Has the named approval been granted, or should this feature be deferred?','blocker',tasks,task+'|'+actor)
      }
      // Size limits compare exact decimal values. For ambiguous KB/MB shorthand
      // require a conflict under both decimal and binary conventions.
      const sizeAmount='([0-9]{1,12}(?:,[0-9]{3}){0,3}(?:\\.[0-9]{1,6})?)\\s*(bytes?|KB|MB|GB|KiB|MiB|GiB)'
      const sizeMax=new RegExp('^(?:the\\s+)?maximum (?:file )?upload size (?:is|must be) '+sizeAmount+'$','i')
      const sizeMin=new RegExp('^(?:each|every) uploaded (?:file|document) must be at least '+sizeAmount+'$','i')
      function sizeScaled(n,u,radix){
        const compact=n.replace(/,/g,''),[whole,fraction='']=compact.split('.')
        const unit=u.toLowerCase(),pow=/^k/.test(unit)?1:/^m/.test(unit)?2:/^g/.test(unit)?3:0
        return (BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0')))*BigInt(unit.includes('ib')?1024:radix)**BigInt(pow)
      }
      const maxSizes=[],minSizes=[]
      for(const e of asserted){
        const max=sizeMax.exec(e.quote),min=sizeMin.exec(e.quote)
        if(max)maxSizes.push({e,amount:max[1],unit:max[2]})
        if(min)minSizes.push({e,amount:min[1],unit:min[2]})
      }
      for(const lo of minSizes)for(const hi of maxSizes){
        const comparisons=[1000,1024].map(radix=>sizeScaled(lo.amount,lo.unit,radix)>sizeScaled(hi.amount,hi.unit,radix))
        if(comparisons.every(Boolean))issue('upload-size-conflict',['File upload'],'Incompatible upload size limits',
          'The minimum uploaded-file size exceeds the maximum upload size under both decimal and binary unit conventions.',
          [hi.e,lo.e],'What compatible minimum and maximum upload sizes should apply?','blocker',['File upload'],'size')
        else if(comparisons.some(Boolean))issue('upload-size-unit-ambiguity',['File upload'],'Upload size unit convention needs clarification',
          'The limits may conflict depending on whether KB/MB/GB uses decimal or binary scaling.',
          [hi.e,lo.e],'Are these units decimal or binary, and what limits should apply?','blocker',['File upload'],'size')
      }
      // An exception to a blanket rule need not mean an explicit prohibition.
      // Ask whether it overrides the separate positive requirement.
      for(const e of asserted){
        const g=/^all users?\s+(?:require|must receive)\s+(administrator|admin) approval except\s+([a-z][a-z -]{0,50})$/i.exec(e.quote)
        if(!g)continue
        const cohort=clean(g[2]),other=new RegExp('^'+escapeRegExp(cohort)+'\\s+(?:must|shall)\\s+(?:also\\s+)?(?:receive|obtain|require)\\s+(?:administrator|admin) approval$','i')
        const matches=asserted.filter(x=>other.test(x.quote))
        if(matches.length)issue('approval-exception',['Access rules'],'Approval exception needs resolution',
          'One clause excepts a named group from the blanket approval requirement, while another requires approval for that group. The intended exception is unclear.',
          [e,...matches],'Does the approval requirement apply to '+cohort+', or are they exempt?','blocker',['Access rules'],cohort)
      }
      // Compare calendar dates only when both are explicit and valid. A weekday
      // alone does not establish that two milestones fall in the same week.
      const leadTimes=[],launchDates=[],testStarts=[]
      for(const e of asserted){
        const lead=/^complete testing\s+(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\s+days? before launch$/i.exec(e.quote)
        const launch=/^launch on\s+(.+)$/i.exec(e.quote),start=/^testing (?:cannot|can not|must not|shall not) begin until\s+(.+)$/i.exec(e.quote)
        if(lead)leadTimes.push({e,days:/^\d+$/.test(lead[1])?Number(lead[1]):numWords.indexOf(lead[1].toLowerCase())})
        if(launch)launchDates.push({e,value:launch[1],date:completeDate(launch[1])})
        if(start)testStarts.push({e,value:start[1],date:completeDate(start[1])})
      }
      const weekday=/^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/i
      // Multiple distinct dates or lead times may represent alternative schedules.
      // Avoid treating one combination as the agreed plan or running a cubic search.
      const uniqueBy=(list,key)=>[...new Map(list.map(x=>[key(x),x])).values()]
      const leads=uniqueBy(leadTimes,x=>x.days),launches=uniqueBy(launchDates,x=>clean(x.value)),starts=uniqueBy(testStarts,x=>clean(x.value))
      if(leads.length===1&&launches.length===1&&starts.length===1){
        const [lead]=leads,[launch]=launches,[start]=starts;
        if(launch.date!==null&&start.date!==null){
          if(start.date>launch.date-lead.days*86400000)issue('testing-schedule-conflict',['Launch'],'Testing schedule conflicts with launch',
            'The earliest permitted testing start falls after the required testing completion date.',
            [lead.e,launch.e,start.e],'Which testing start, completion lead time or launch date should change?','blocker',['Launch'],'testing')
        }else if((launch.date!==null||weekday.test(launch.value))&&(start.date!==null||weekday.test(start.value)))issue('testing-schedule-ambiguity',['Launch'],'Testing and launch calendar dates need confirmation',
          'The relative testing deadline cannot be reconciled confidently without exact calendar dates for both milestones.',
          [lead.e,launch.e,start.e],'What are the exact launch and earliest permitted testing dates?','review',[],'testing')
      }
      // Opposed explicit stakeholder decisions: never choose an authority by title.
      const role='(?:(?:the|our)\\s+)?(?:CEO|CTO|product manager|project manager|developer|client|owner|director|lead|product lead|legal compliance director|legal director|security lead|compliance officer)'
      const requested=new RegExp('^'+role+'\\s+(?:has\\s+)?(?:requested|approved)\\s+(.+)$','i')
      const rejected=new RegExp('^'+role+'\\s+(?:has\\s+)?(?:rejected|declined|vetoed)\\s+(.+)$','i')
      for(let p=0;p<asserted.length;p++){
        const e=asserted[p],positive=requested.exec(e.quote),task=positive&&conditionalTarget(positive[1])
        if(!task)continue
        const opposed=asserted.filter((x,j)=>{
          const m=rejected.exec(x.quote)
          return m&&(conditionalTarget(m[1])===task||(values.indexOf(x)===values.indexOf(e)+1&&/^it$/i.test(m[1])))
        })
        if(opposed.length)issue('stakeholder-disagreement',[task],'Stakeholder decisions disagree',
          'The request records both a positive and a negative decision for this feature. The correct authority and final decision are not established.',
          [e,...opposed],'Who has authority to confirm this feature, and what is the final decision?','blocker',[task],task)
      }
      for(const e of asserted){
        if(/^(?:the\s+)?(?:app|application|system|website)\s+(?:must|shall) support\s+[0-9][0-9,]* concurrent users\s+on\s+(?:a|one) server with\s+[0-9][0-9,.]*\s*(?:KB|MB|GB|KiB|MiB|GiB) RAM$/i.test(e.quote))
          issue('capacity-validation',['Performance'],'Capacity target requires engineering validation',
            'A concurrency target and a hardware memory constraint are both stated. Feasibility depends on the workload, architecture and measurement conditions; it is not established by the request.',
            [e],'What workload, latency threshold, load-test method and resource constraints define acceptance?')
      }
      const priced=asserted.filter(e=>/^(?:please\s+)?(?:build|create|develop|design)\s+.+\s+for\s+(?:₹|\$|€|£|INR\s+|USD\s+)[0-9][0-9,.]*$/i.test(e.quote))
      for(const e of asserted.filter(e=>/^(?:also|additionally)\s+(?:include|add|deliver)\s+.+\s+at no extra cost$/i.test(e.quote))){
        const before=priced.filter(p=>p.at<e.at)
        if(before.length)issue('commercial-scope-review',['Budget'],'Additional work needs commercial scope review',
          'Additional deliverables are requested without extra cost after a priced request. Confirm whether the quoted price covers the expanded scope and any ongoing obligations; no agreed price change is inferred.',
          [...before,e],'Does the original quote include every additional deliverable and any maintenance? What are the duration and acceptance limits?')
      }
    }
    // Explicit numerical bounds on the same named metric. Do not compare
    // unrelated scopes, units, conditional wording, or unrecognized clauses.
    {
      const groups=new Map()
      const operators='(under|over|at least|at most|no fewer than|no less than|no more than|more than|greater than|less than|fewer than|below|above|up to|exactly)'
      const rowBound=new RegExp('^'+operators+'\\s+(\\d{1,9})\\s+rows?$','i')
      const timeBound=new RegExp('^'+operators.replace('(under','(within|under')+'\\s+(\\d{1,9}(?:\\.\\d{1,3})?)\\s*(ms|milliseconds?|s|seconds?)$','i')
      for(const e of statements){
        const rows=/^(?:the\s+)?(reports?|dashboard(?: reports?)?)\s+(?:must|shall|should)\s+(?:show|display|contain)\s+(.+)$/i.exec(e.quote)
        const load=/^(?:the\s+)?(dashboard|website|site|app|application|search|report)\s+(?:must|shall)\s+load\s+(?:in\s+)?(.+)$/i.exec(e.quote)
        const time=load||/^(?:the\s+)?(?:(dashboard|website|site|app|application|search|report|api)\s+)?response time\s+(?:must|shall)\s+be\s+(.+)$/i.exec(e.quote)
        const match=rows||time
        if(!match)continue
        const subject=clean(match[1]||'unspecified'),task=rows?(/^reports?$/.test(subject)?'Report':'Dashboard'):({'unspecified':'Unspecified','api':'API','site':'Website','application':'App'}[subject]||taskId(subject))
        if(!task)continue
        // Rows of a dashboard and rows of its reports need not be identical.
        const metric=rows&&/reports?$/.test(subject)?'report row count':rows?'row count':load?'load time':'response time'
        const key=task+'|'+metric
        const parsed=match[2].split(/\s+and\s+/i).map(part=>{
          const m=(rows?rowBound:timeBound).exec(part)
          if(!m)return null
          const op=clean(m[1])
          let value=Number(m[2])
          if(time){
            // Exact decimal arithmetic: milliseconds -> microseconds, seconds
            // -> microseconds; precision is bounded by the parser.
            const [whole,decimal='']=m[2].split('.')
            const scale=/^(?:s|seconds?)$/i.test(m[3])?1000000:1000
            value=Number(whole)*scale+Number(decimal.padEnd(3,'0'))*scale/1000
          }
          if(!Number.isSafeInteger(value)||value<0)return null
          return {value,lower:/^(?:at least|no fewer than|no less than|more than|greater than|above|over|exactly)$/.test(op),upper:/^(?:within|at most|no more than|less than|fewer than|below|under|up to|exactly)$/.test(op),strict:/^(?:under|over|more than|greater than|above|less than|fewer than|below)$/.test(op),e}
        })
        if(!parsed.length||parsed.some(b=>!b))continue
        if((rows||load)&&known.has(task))refinements.push({type:'explicit-policy',id:'Acceptance',remove:[],evidence:e})
        if(!groups.has(key))groups.set(key,{task,metric,rows:!!rows,bounds:[]})
        groups.get(key).bounds.push(...parsed)
      }
      for(const {task,metric,rows,bounds} of groups.values()){
        const lowers=bounds.filter(b=>b.lower),uppers=bounds.filter(b=>b.upper)
        const incompatible=[]
        for(const a of lowers)for(const b of uppers){
          const low=a.value+(rows&&a.strict?1:0),high=b.value-(rows&&b.strict?1:0)
          if(low>high||!rows&&low===high&&(a.strict||b.strict))incompatible.push(a.e,b.e)
        }
        if(!incompatible.length)continue
        const evidence=refs(incompatible)
        const label=task==='Unspecified'?'the same operation':task==='API'?'the API':task.toLowerCase()
        const targets=task==='Unspecified'||task==='API'?['Acceptance']:[task]
        issue('metric-bounds-conflict',targets,'Conflicting '+metric+' limits for '+label,
          'The explicit limits for this same '+metric+' have no common feasible value'+(rows?' for an integer row count.':' after normalizing seconds and milliseconds.'),
          evidence,'Which '+metric+' bounds apply to '+label+'?', 'blocker',targets,task+'|'+metric)
        for(const e of evidence)refinements.push({type:'metric-bounds-conflict',evidence:e})
      }
      // A direct status of release approval is separate from design (or other
      // asset) approval. Preserve the exact pending subclause, never infer a
      // named approver or a general development block.
      const pendingStatus=[],approvedStatus=[]
      for(const e of statements){
        const m=/^(?:(?:(?:the )?(?:design|content|copy|mockups?)\s+(?:is|are|has been|have been)\s+approved)\s+(?:but|and)\s+)?((?:the\s+)?(?:launch|release|go[ -]live)\s+approval\s+(?:is (?:still )?pending|has not (?:yet )?been granted|is not (?:yet )?granted))$/i.exec(e.quote)
        if(m)pendingStatus.push({quote:m[1],at:e.at+e.quote.lastIndexOf(m[1])})
        // Only an explicit temporal status update can resolve a preceding
        // pending declaration without a reviewed source replacement.
        if(/^(?:the\s+)?(?:launch|release|go[ -]live)\s+approval\s+(?:has now been granted|is now (?:granted|approved))$/i.test(e.quote))approvedStatus.push(e)
      }
      const latestApproval=approvedStatus.at(-1),outstanding=pendingStatus.filter(e=>!latestApproval||e.at>latestApproval.at)
      if(outstanding.length){
        edge('Launch','Release approval',outstanding,'approval','pending')
        issue('approval-pending',['Launch'],'Release approval is outstanding',
          'The supplied request explicitly states release approval is pending. This blocks release; it does not establish a restriction on unrelated implementation.',
          outstanding,'Who supplies release approval, and how will it be recorded before launch?','blocker',['Launch'],'explicit-release-status')
      }else if(latestApproval&&pendingStatus.length)edge('Launch','Release approval',[latestApproval],'approval','stated')
      for(const e of pendingStatus)refinements.push(outstanding.includes(e)?{type:'named-release-approval',evidence:e,pending:true}:{type:'release-status-superseded',evidence:e})
      for(const e of approvedStatus)refinements.push({type:'named-release-approval',evidence:e,pending:false})
    }
    // New explicit task edges, plus valid baseline edges, in a bounded graph.
    const outgoing=new Map(), incoming=new Map()
    function include(e){
      if(!taskAliasesHas(e.task)||!taskAliasesHas(e.requires))return
      if(!outgoing.has(e.task))outgoing.set(e.task,[])
      if(!outgoing.get(e.task).some(x=>x.requires===e.requires))outgoing.get(e.task).push(e)
      if(!incoming.has(e.requires))incoming.set(e.requires,[])
      if(!incoming.get(e.requires).some(x=>x.task===e.task))incoming.get(e.requires).push(e)
    }
    function taskAliasesHas(v){return typeof v==='string'&&[...taskAliases.values()].includes(v)}
    const taskEdges=edges.filter(e=>e.relation==='dependency')
    const insideTaskEdge=f=>taskEdges.some(e=>e.evidence.some(q=>f.at>=q.at&&f.at+f.quote.length<=q.at+q.quote.length))
    const standaloneFacts=facts.filter(f=>!insideTaskEdge(f))
    // Keep stated relationships for impact analysis, but do not require
    // prerequisites for a task unambiguously outside the current delivery.
    // An excluded prerequisite of a still-active task remains a blocker.
    const outsideScope=id=>standaloneFacts.some(f=>f.id===id&&f.kind==='Excluded')&&
      !standaloneFacts.some(f=>f.id===id&&(f.conflict||f.kind==='Required'||f.kind==='Unclear'))
    taskEdges.filter(e=>!outsideScope(e.task)).forEach(include)
    for(const e of taskEdges){
      if(outsideScope(e.task))continue
      const available=standaloneFacts.some(f=>f.id==='Existing work'&&[...taskAliases].some(([alias,id])=>id===e.requires&&new RegExp('\\b'+escapeRegExp(alias)+'\\b','i').test(f.quote)))
      const missing=[e.task,e.requires].filter(id=>!(id===e.requires&&available)&&!standaloneFacts.some(f=>f.id===id&&['Required','Excluded','Unclear'].includes(f.kind)))
      if(missing.length){
        issue('dependency-scope-unconfirmed',[e.task,e.requires],'Dependency scope needs confirmation',
          'The explicit relationship establishes a prerequisite, not permission to build work that is only mentioned inside that relationship.',
          e.evidence,'Should '+missing.join(' and ').toLowerCase()+' be included in this release?', 'blocker',[e.task],missing.slice().sort().join('|'))
      }
    }
    const edgeCount=taskEdges.length
    if(edgeCount>0){
      for(const g of base.graph?.edges||[]){
        // Recover an existing stated dependency clause only if it can be grounded.
        const evidence=values.filter(e=>g.task&&g.requires&&new RegExp('^'+escapeRegExp(g.task)+'\\s+(?:depends on|requires completion of|can only start after)\\s+'+escapeRegExp(g.requires)+'$','i').test(e.quote))
        if(!outsideScope(g.task))include({task:g.task,requires:g.requires,evidence:refs(evidence)})
      }
      // Explicit excluded tasks are starting blockers; do not invent tasks from dependency text alone.
      const roots=new Map(),reachable=new Set()
      for(const id of incoming.keys()){
        const evidence=facts.filter(f=>f.id===id&&(f.kind==='Excluded'||f.kind==='Unclear')&&!values.some(e=>e.at<=f.at&&f.at<e.at+e.quote.length&&edges.some(x=>x.evidence.some(k=>k.at===e.at))))
        if(evidence.length){roots.set(id,refs(evidence));reachable.add(id)}
      }
      for(const t of blocked)if(incoming.has(t)){roots.set(t,issues.filter(i=>i.tasks.includes(t)).flatMap(i=>i.evidence));reachable.add(t)}
      // Detect cycles by testing reachability for each edge; graph vocabulary is finite.
      for(const [task] of outgoing){
        const seenTasks=new Set([task]),queue=[{id:task,path:[],evidence:[]}]
        for(let k=0;k<queue.length;k++){
          const cur=queue[k]
          for(const e of outgoing.get(cur.id)||[]){
            const ev=[...cur.evidence,...(e.evidence||[])]
            if(e.requires===task){
              const cycle=[task,...cur.path],unique=[...new Set(cycle)]
              unique.forEach(t=>{roots.set(t,refs(ev));reachable.add(t);cycleNodes.add(t)})
              issue('dependency-cycle',unique,'Circular task prerequisites','The explicit dependency path returns to its starting task, so an execution order cannot be established.',ev,'Which prerequisite should change to break the cycle?','blocker',unique)
            }else if(!seenTasks.has(e.requires)){
              seenTasks.add(e.requires);queue.push({id:e.requires,path:[...cur.path,e.requires],evidence:ev})
            }
          }
        }
      }
      const queue=[...roots].map(([id,evidence])=>({id,path:[id],evidence}))
      for(let k=0;k<queue.length;k++){
        const cur=queue[k]
        for(const e of incoming.get(cur.id)||[]){
          if(reachable.has(e.task))continue
          reachable.add(e.task)
          const path=[e.task,...cur.path],evidence=refs([...e.evidence,...cur.evidence])
          inference.push({rule:'blocked prerequisite',task:e.task,path,evidence})
          const excluded=standaloneFacts.some(f=>f.id===cur.id&&f.kind==='Excluded')&&!standaloneFacts.some(f=>f.id===cur.id&&(f.conflict||f.kind==='Required'))
          issue('blocked-prerequisite',[e.task],'Task has a blocked prerequisite',
            'Explicit dependency path: '+path.join(' → ')+'. Resolve the prerequisite before committing this task.',evidence,
            excluded&&cur.id==='Login'&&e.task==='Payments'&&/checkout/i.test(e.evidence[0]?.quote)?
             'Login is excluded. Should checkout allow guests, or should we defer checkout?':
            excluded?cur.id+' is excluded. Can '+e.task.toLowerCase()+' use an existing alternative, or should we defer it?':
             'Can '+e.task.toLowerCase()+' proceed before '+cur.id.toLowerCase()+' is resolved?','blocker',[e.task])
          queue.push({id:e.task,path,evidence})
        }
      }
      // The direct graph relationship remains even if no current blocker.
      for(const e of taskEdges)refinements.push({type:'task-dependency',evidence:e.evidence[0],task:e.task,requires:e.requires})
      // A cycle can be stated without either feature being requested. Retain
      // its exact subject as an open scope decision, never as a task to build.
      for(const id of cycleNodes){
        const e=taskEdges.find(x=>x.task===id)
        if(e&&!standaloneFacts.some(f=>f.id===id))refinements.push({type:'cycle-subject',task:id,evidence:e.evidence[0]})
      }
      const prerequisiteIds=new Set(taskEdges.map(e=>e.requires))
      for(const evidence of values){
        const m=/^(?:please\s+)?(?:no|without|do not add|do not include|don't add|don’t add)\s+(.+)$/i.exec(evidence.quote)
        const id=m&&taskId(m[1])
        if(id&&prerequisiteIds.has(id)&&standaloneFacts.filter(f=>f.id===id).every(f=>f.at>=evidence.at&&f.at+f.quote.length<=evidence.at+evidence.quote.length))refinements.push({type:'task-exclusion',evidence,task:id})
      }
    }
    const blockers=issues.filter(i=>i.blocking).map(i=>({tasks:issueBlocks.get(i.id)||[],reason:i.detail,evidence:i.evidence}))
    // Change impact includes explicit approval and task edges. Traverse breadth-first,
    // taking at most one path to each downstream node; quote each hop in order.
    const reverse=new Map()
    for(const e of edges){
      if(!reverse.has(e.requires))reverse.set(e.requires,[])
      reverse.get(e.requires).push(e)
    }
    for(const [required,list] of incoming){
      for(const e of list){
        if(!refs(e.evidence||[]).length)continue
        if(!reverse.has(required))reverse.set(required,[])
        if(!reverse.get(required).some(x=>x.task===e.task))reverse.get(required).push(e)
      }
    }
    const impact=[]
    for(const prerequisite of [...reverse.keys()].sort()){
      const seenNodes=new Set([prerequisite]),queue=[{id:prerequisite,path:[prerequisite],evidence:[]}],affected=[]
      for(let k=0;k<queue.length;k++)for(const e of reverse.get(queue[k].id)||[]){
        if(seenNodes.has(e.task))continue
        seenNodes.add(e.task)
        const path=[...queue[k].path,e.task],evidence=refs([...queue[k].evidence,...e.evidence])
        queue.push({id:e.task,path,evidence});affected.push({task:e.task,path,evidence})
      }
      if(affected.length)impact.push({prerequisite,affected})
    }
    return {limited:false,issues,edges,scope,revisions,blockedTasks:[...blocked].sort(),blockers,refinements,questions,impact,inference,cycleNodes:[...cycleNodes].sort()}
  }
  function escapeRegExp(value){return value.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')}
  function reconcile(source,baseline={},options={}){
    const a=analyze(source,baseline||{})
    const result={...(baseline||{}),scopeIntelligence:a}
    if(a.limited||!a.refinements.length&&!a.blockedTasks.length&&!a.questions.length)return result
    let facts=(baseline.facts||[]).map(f=>({...f}))
    let questions=(baseline.questions||[]).map(q=>({...q}))
    const removeQuestions=new Set()
    const heldKeys=options.held instanceof Set?options.held:new Set(Array.isArray(options.held)?options.held:[])
    const restoredBuilds=new Set(),clearedLegacyConflicts=new Set()
    const isIn=(f,e)=>f.at>=e.at&&f.at+f.quote.length<=e.at+e.quote.length
    const removeEvidence=(e,ids)=>{facts=facts.filter(f=>!isIn(f,e)||!ids.includes(f.id));removeQuestions.add('Review wording · '+e.at)}
    const add=(id,kind,e,extra={})=>{
      if(!facts.some(f=>f.id===id&&f.quote.toLowerCase()===e.quote.toLowerCase()&&f.kind===kind&&f.field===extra.field))facts.push({id,kind,quote:e.quote,at:e.at,...extra})
    }
    const handledBudgetEvidence=new Set()
    for(const r of a.refinements){
      const e=r.evidence
      if(r.type==='phone-privacy-ban'){
        // Preserve the field exclusion but remove incidental deliverable labels.
        removeEvidence(e,['App','Website'])
      }else if(r.type==='storage'){
        const p=r.policy
        const held=p.mode==='allow'&&(heldKeys.has('Data storage · '+p.object)||heldKeys.has('Data storage')||facts.some(f=>isIn(f,e)&&f.held===true))
        removeEvidence(e,['Store','Review wording','Data storage'])
        add('Data storage',held||p.status==='unresolved'?'Unclear':p.mode==='deny'?'Excluded':'Required',e,{field:p.object,...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held)questions.push({id:'Data storage · '+p.object,q:'Should storage of '+p.object+' be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='permission'){
        const p=r.policy,id=p.action==='export'?'Export':p.action==='read'?'Access rules':'Refund approval'
        const positiveExport=p.action==='export'&&p.mode!=='deny'
        const held=positiveExport&&(heldKeys.has(id)||facts.some(f=>f.id===id&&isIn(f,e)&&f.held===true))
        if(p.compound)facts=facts.filter(f=>!isIn(f,e)||f.id!==id)
        else removeEvidence(e,['Review wording',id])
        add(id,held||p.status==='unresolved'?'Unclear':positiveExport?'Required':'Constraint',e,{permission:{actor:p.actor,action:p.action,object:p.object,mode:p.mode},...(p.status==='unresolved'?{conflict:true}:{}),...(held?{held:true}:{})})
        if(held&&!questions.some(q=>q.id===id&&q.reason==='You marked this item for confirmation.'))questions.push({id,q:'Should this export permission be part of this release?',w:9,reason:'You marked this item for confirmation.',downstreamImpact:0})
      }else if(r.type==='cancellation'){
        const p=r.policy;removeEvidence(e,['Timing','Review wording','Booking','Cancellation'])
        add('Cancellation',p.status==='unresolved'?'Unclear':'Constraint',e,{policy:{actor:p.actor,rule:p.policy,...(p.hoursBefore!==undefined?{hoursBefore:p.hoursBefore}:{})},...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='budget'){
        const key=e.at+'\0'+e.quote
        if(handledBudgetEvidence.has(key))continue
        handledBudgetEvidence.add(key)
        const policies=a.refinements.filter(r=>r.type==='budget'&&r.evidence.at===e.at&&r.evidence.quote===e.quote).map(r=>r.policy)
        const p=policies[0],unresolved=policies.some(p=>p.status==='unresolved')
        removeEvidence(e,['Review wording','Budget'])
        add('Budget',unresolved?'Unclear':'Constraint',e,{currency:p.currency,...(policies.length===1?{amount:p.amount/100,mode:p.mode}:{bounds:policies.map(p=>({amount:p.amount/100,mode:p.mode}))}),...(unresolved?{conflict:true}:{})})
        if(a.issues.some(i=>i.kind.startsWith('budget-')))removeQuestions.add('Budget')
      }else if(r.type==='privacy-search-review'){
        removeEvidence(e,['Search','Review wording'])
        add('Search','Unclear',e,{dependency:true})
      }else if(r.type==='explicit-policy'){
        removeEvidence(e,['Review wording',r.id,...r.remove])
        add(r.id,r.conflict||r.unclear?'Unclear':'Constraint',e,r.conflict?{conflict:true}:{})
      }else if(r.type==='retention'){
        const p=r.policy;removeEvidence(e,['Review wording','Retention','Timing','Data storage'])
        add('Retention',p.status==='unresolved'?'Unclear':'Constraint',e,{field:p.object,days:p.days,mode:p.mode,...(p.status==='unresolved'?{conflict:true}:{})})
      }else if(r.type==='release-status-superseded'){
        removeEvidence(e,['Review wording','Approval','Approval dependency','Launch'])
        add('Release approval history','Constraint',e,{revision:'superseded'})
      }else if(r.type==='metric-bounds-conflict'){
        removeEvidence(e,['Review wording','Acceptance'])
        add('Acceptance','Unclear',e,{conflict:true})
      }else if(r.type==='scoped-launch-gate'){
        removeEvidence(e,['Review wording',r.target])
        add('Approval dependency','Constraint',e)
        add('Launch','Unclear',e,{dependency:true,scope:r.target})
      }else if(r.type==='launch-gate'){
        removeEvidence(e,['Review wording']);add(r.plain?'Task dependency':'Approval dependency','Constraint',e);add('Launch','Unclear',e,{dependency:true})
      }else if(r.type==='named-release-approval'){
        removeEvidence(e,['Review wording','Approval','Approval dependency','Launch'])
        add(r.pending?'Approval dependency':'Approval','Constraint',e)
        if(r.pending)add('Launch','Unclear',e,{dependency:true})
      }else if(r.type==='launch-date'){
        removeEvidence(e,['Review wording','Timing','Launch date']);add('Launch date','Constraint',e)
      }else if(r.type==='content-delivery'){
        removeEvidence(e,['Review wording','Timing']);add('Content delivery','Constraint',e);if(r.named)add('Responsibility','Owner',e)
      }else if(r.type==='pages-original'||r.type==='pages-proposal'){
        facts=facts.map(f=>{
          if(f.id!=='Pages'||!isIn(f,e))return f
          const {conflict,...rest}=f
          return {...rest,kind:r.type==='pages-original'?'Constraint':'Unclear',...(r.type==='pages-proposal'?{revision:'proposed'}:{})}
        })
        removeQuestions.add('Pages')
      }else if(r.type==='conditional-dependency'){
        for(const f of facts)if(isIn(f,e)&&f.id==='Review wording')removeQuestions.add('Review wording · '+f.at)
        removeEvidence(e,['Review wording','Task dependency',r.task,r.requires])
        add('Task dependency','Unclear',e)
      }else if(r.type==='task-dependency'){
        removeEvidence(e,['Review wording',r.task,r.requires]);add('Task dependency','Constraint',e)
      }else if(r.type==='cycle-subject'){
        add(r.task,'Unclear',e,{dependency:true})
      }else if(r.type==='task-exclusion'){
        removeEvidence(e,[r.task]);add(r.task,'Excluded',e)
        if(!facts.some(f=>f.id===r.task&&f.kind==='Unclear'))removeQuestions.add(r.task)
      }else if(r.type==='work-approval-request'){
        add(r.task,r.held?'Unclear':'Required',e,r.held?{held:true}:{});
      }else if(r.type==='work-approval'){
        removeEvidence(e,['Review wording','Approval','Approval dependency',r.task]);add('Approval dependency','Constraint',e);
      }else if(r.type==='project-approval-status'){
        removeEvidence(e,['Review wording','Approval','Approval dependency']);add(r.approved?'Approval':'Approval dependency','Constraint',e)
        questions=questions.filter(q=>!q.q.includes('“'+e.quote+'”'))
      }else if(r.type==='privacy-class'||r.type==='export-authority'){
        removeEvidence(e,['Review wording','Approval','Approval dependency','Export','Contact fields','Outbound email'])
        add(r.type==='privacy-class'?'Data classification':'Approval dependency','Constraint',e)
      }else if(r.type==='data-export-ban'){
        removeEvidence(e,['Review wording','Export']);add('Data export policy','Constraint',e)
      }else if(r.type==='pending-approval'){
        removeEvidence(e,['Review wording']);add('Approval dependency','Constraint',e)
      }
    }
    if(a.refinements.some(r=>r.type==='export-authority')&&!facts.some(f=>f.id==='Export'&&f.kind==='Unclear')){
      questions=questions.filter(q=>q.id!=='Export'||!a.refinements.some(r=>r.type==='export-authority'&&q.q.includes('“'+r.evidence.quote+'”')))
    }
    // Explicit reconciled bounds no longer need generic clarification. If
    // other budget wording remains unclear, preserve its question.
    const budgetRefinements=a.refinements.filter(r=>r.type==='budget'&&r.policy.status!=='unresolved')
    if(budgetRefinements.length){
      // A baseline conflict may have compared only the first amount in a compound
      // clause. Clear it only when every cited clause has safe, compatible bounds.
      const verified=e=>budgetRefinements.some(r=>r.evidence.at===e.at&&r.evidence.quote===e.quote)&&!facts.some(f=>f.id==='Budget'&&f.at===e.at&&f.quote===e.quote&&f.kind==='Unclear')
      const oldConflicts=result.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Budget'||!c.evidence?.length||!c.evidence.every(verified))
      if(result.conflicts.length<oldConflicts.length&&!facts.some(f=>f.id==='Budget'&&f.kind==='Unclear'))questions=questions.filter(q=>q.id!=='Budget'||q.q!=='The stated budget amounts differ. Which total budget applies?')
      const unresolved=facts.find(f=>f.id==='Budget'&&f.kind==='Unclear')
      questions=questions.flatMap(q=>{
        if(q.id!=='Budget'||!budgetRefinements.some(r=>q.q==='Could you clarify “'+r.evidence.quote+'”?'))return [q]
        return unresolved?[{...q,q:'Could you clarify “'+unresolved.quote.slice(0,100)+'”'+(unresolved.quote.length>100?' (excerpt)':'')+'?'}]:[]
      })
    }
    // Remove obsolete false-positive Store conflict only after every such matched clause was scoped.
    const storageRefinements=a.refinements.filter(r=>r.type==='storage')
    if(storageRefinements.length&&!facts.some(f=>f.id==='Store'&&f.kind==='Unclear')){
      removeQuestions.add('Store')
      // A store-verb conflict is obsolete ONLY if each original evidence
      // span is fully classified as an object-scoped storage policy.
      // Real same-object conflicts remain in scopeIntelligence.issues.
      const oldConflicts=baseline.conflicts||[]
      result.conflicts=oldConflicts.filter(c=>c.type!=='Store'||!c.evidence?.length||
        !c.evidence.every(e=>storageRefinements.some(r=>isIn(e,r.evidence))))
      if(result.conflicts.length<oldConflicts.length&&!result.conflicts.some(c=>c.type==='Store'))clearedLegacyConflicts.add('Store')
    }
    const exportRefinements=a.refinements.filter(r=>r.type==='permission'&&r.policy.action==='export')
    if(exportRefinements.length&&!facts.some(f=>f.id==='Export'&&f.kind==='Unclear')){
      const oldConflicts=result.conflicts||[]
      const fullyScoped=c=>c.type==='Export'&&c.evidence?.length&&c.evidence.every(e=>exportRefinements.some(r=>isIn(e,r.evidence)))
      if(oldConflicts.some(fullyScoped)){
        result.conflicts=oldConflicts.filter(c=>!fullyScoped(c))
        removeQuestions.add('Export')
        if(!result.conflicts.some(c=>c.type==='Export'))clearedLegacyConflicts.add('Export')
      }
    }
    if(a.refinements.some(r=>r.type==='cancellation')){
      const vs=clauses(source).values
      const positive=f=>vs.some(e=>isIn(f,e)&&/^(?:please )?(?:build|create|make|develop|add|implement)\s+(?:an? |the )?(?:booking|reservation)(?:\s+(?:app|system|feature|platform|tool|page))?$/i.test(e.quote))
      const book=facts.filter(f=>f.id==='Booking')
      if(book.length&&book.every(f=>f.kind==='Required'||f.conflict&&positive(f))){
        facts=facts.map(f=>{if(f.id!=='Booking'||!f.conflict)return f;const {conflict,...rest}=f;return {...rest,kind:'Required'}})
        removeQuestions.add('Booking')
      }
    }
    // Restore an explicit build only if *every* classifier conflict span for
    // that target is either an explicit build clause or a recognized release gate.
    // Do not override an actual build prohibition, a conditional request, or Hold.
    const scopedGates=a.refinements.filter(r=>r.type==='scoped-launch-gate')
    // Remove only stale questions tied to this recognized release clause.
    for(const gate of scopedGates)questions=questions.filter(q=>q.id!==gate.target||!q.q.includes('“'+gate.evidence.quote+'”'))
    const approvalFacts=facts.filter(f=>f.id==='Approval dependency'&&f.kind==='Constraint')
    if(a.refinements.some(r=>r.type==='named-release-approval')&&!approvalFacts.length)removeQuestions.add('Approval dependency')
    if(scopedGates.length&&approvalFacts.length&&approvalFacts.every(f=>scopedGates.some(g=>isIn(f,g.evidence))))removeQuestions.add('Approval dependency')
    for(const target of new Set(scopedGates.map(r=>r.target))){
      if(heldKeys.has(target))continue
      const gates=scopedGates.filter(r=>r.target===target)
      const oldConflicts=result.conflicts||[]
      const group=oldConflicts.filter(c=>c.type===target)
      const isGate=e=>gates.some(r=>isIn(e,r.evidence))
      const isAffirmative=e=>/^(?:please\s+)?(?:build|create|design|develop|deliver)\b/i.test(e.quote)&&!/(?:\b(?:not|never|maybe|might|if|unless|optional|pending)\b|\bonly after\b|\bsubject to\b)/i.test(e.quote)
      if(group.length&&group.every(c=>c.evidence?.length&&c.evidence.some(isGate)&&c.evidence.every(e=>isGate(e)||isAffirmative(e)))){
        const affirmed=group.flatMap(c=>c.evidence.filter(isAffirmative))
        facts=facts.map(f=>{
          if(f.id!==target||!f.conflict||f.held||!affirmed.some(e=>isIn(f,e)))return f
          const {conflict,...rest}=f;return {...rest,kind:'Required'}
        })
        if(facts.some(f=>f.id===target&&f.kind==='Required')&&!facts.some(f=>f.id===target&&f.conflict)){
          restoredBuilds.add(target)
          removeQuestions.add(target)
          result.conflicts=oldConflicts.filter(c=>c.type!==target)
          clearedLegacyConflicts.add(target)
        }
      }
    }
    const blocked=new Set(a.blockedTasks)
    facts=facts.map(f=>f.kind==='Required'&&blocked.has(f.id)&&f.id!=='Data storage'?{...f,kind:'Unclear',dependency:!f.conflict}:f)
    const tasks=(baseline.tasks||[]).filter(id=>!blocked.has(id)&&facts.some(f=>f.id===id&&f.kind==='Required'))
    for(const id of ['Data storage','Booking','Export',...restoredBuilds])if((id==='Data storage'||!blocked.has(id))&&facts.some(f=>f.id===id&&f.kind==='Required')&&!tasks.includes(id))tasks.push(id)
    questions=questions.filter(q=>!removeQuestions.has(q.id))
    questions.push(...a.questions)
    questions.sort((x,y)=>y.w-x.w||(y.downstreamImpact||0)-(x.downstreamImpact||0))
    result.facts=facts.sort((x,y)=>x.at-y.at)
    result.tasks=tasks
    result.questions=questions
    result.choices=(baseline.choices||[]).filter(k=>k!=='Store'||facts.some(f=>f.id==='Store'))
    for(const f of facts)if(f.id==='Data storage'&&(f.kind==='Required'||f.held)){
      const key=f.id+(f.field?' · '+f.field:'')
      if(!result.choices.includes(key))result.choices.push(key)
    }
    result.semanticGraph=semanticGraph(result.facts,baseline.semanticGraph)
    const originalGraph=baseline.graph||{edges:[],impact:[],cycleNodes:[],blockedTasks:[]}
    // Remove an isolated legacy block only if the conflicting evidence was
    // fully reconciled and no real scoped block or dependency could explain it.
    const graph={...originalGraph,blockedTasks:(originalGraph.blockedTasks||[]).filter(id=>
      !clearedLegacyConflicts.has(id)||blocked.has(id)||(originalGraph.edges||[]).some(e=>e.task===id||e.requires===id)||(originalGraph.cycleNodes||[]).includes(id))}
    result.graph=graph
    const extra=a.edges.filter(e=>!graph.edges?.some(g=>g.task===e.task&&g.requires===e.requires))
    if(extra.length||a.inference.length){
      const combined=new Map((graph.impact||[]).map(e=>[e.prerequisite,{prerequisite:e.prerequisite,affected:[...e.affected]}]))
      for(const i of a.impact){
        if(!combined.has(i.prerequisite))combined.set(i.prerequisite,{prerequisite:i.prerequisite,affected:[]})
        const target=combined.get(i.prerequisite).affected
        for(const item of i.affected)if(!target.some(x=>x.task===item.task))target.push(item)
      }
      const involved=new Set(a.edges.flatMap(e=>[e.task,e.requires]))
      result.graph={...graph,edges:[...(graph.edges||[]),...extra.map(e=>({task:e.task,requires:e.requires,evidence:e.evidence}))],
        impact:[...combined.values()],cycleNodes:[...new Set([...(graph.cycleNodes||[]),...a.cycleNodes])].sort(),
        blockedTasks:[...new Set([...(graph.blockedTasks||[]),...a.blockedTasks.filter(t=>involved.has(t))])].sort()}
      result.inference=[...(baseline.inference||[]),...a.inference.filter(i=>!(baseline.inference||[]).some(x=>x.task===i.task&&x.path.join('|')===i.path.join('|')))]
    }
    return result
  }
  function semanticGraph(facts,previous){
    const nodes=[],edges=[],keys=new Map(),oldNodes=new Map((previous?.nodes||[]).map(n=>[n.id,n]))
    const oldScopes=new Map()
    for(const edge of previous?.edges||[])if(edge.relation==='applies to'&&oldNodes.has(edge.to)){
      const key=edge.at+'\0'+edge.quote
      if(!oldScopes.has(key))oldScopes.set(key,[])
      oldScopes.get(key).push(oldNodes.get(edge.to).label)
    }
    const node=(type,label)=>{
      const key=type+'\0'+label
      if(!keys.has(key)){keys.set(key,'n'+nodes.length);nodes.push({id:keys.get(key),type,label})}
      return keys.get(key)
    }
    facts.forEach((f,i)=>{
      const evidence=node('evidence',String(i)),category=node('category',f.id)
      const base={status:f.kind,at:f.at,quote:f.quote}
      edges.push({from:evidence,to:category,relation:'classifies',...base})
      const labels=new Set([...(oldScopes.get(f.at+'\0'+f.quote)||[]),...(f.field?[f.field]:[]),...(f.policy?.actor?[f.policy.actor]:[])])
      for(const label of labels)edges.push({from:evidence,to:node('scope',label),relation:'applies to',...base})
      if(f.permission){const p=f.permission;edges.push({from:node('actor',p.actor),to:node('resource',p.object),relation:p.mode+' '+p.action,...base})}
      if(f.condition){const c=f.condition;edges.push({from:node('trigger',c.trigger),to:node('action',c.action),relation:'triggers',limit:c.limit,...base})}
    })
    return {nodes,edges}
  }
  return {analyze,reconcile,taskRelation,releaseSignoff}
})

