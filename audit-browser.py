import os,re
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}'
def assert_compact_confirmed_scope(browser):
 metrics=[]
 for width in (360,1280):
  con=browser.new_context(viewport={'width':width,'height':800})
  p=con.new_page()
  p.goto(url)
  p.locator('#raw').fill('Build a website. Add a blog. Add login. Add search.')
  p.locator('#run').click()
  card=p.locator('.first-action-grid > div').first
  chips=card.locator('button.first-action-link')
  expect(chips).to_have_count(3)
  expect(card.locator('p')).to_have_text('+1 more below')
  measured=card.evaluate("""el=>{
    const box=el.getBoundingClientRect();
    const chips=[...el.querySelectorAll('button.first-action-link')].map(x=>x.getBoundingClientRect());
    const more=el.querySelector('p').getBoundingClientRect();
    return {height:Math.round(box.height),rows:new Set(chips.map(x=>Math.round(x.top))).size,
      fits:chips.every(x=>x.left>=box.left&&x.right<=box.right+1&&x.height>=44),
      moreBelow:more.top>=Math.max(...chips.map(x=>x.bottom))-1,
      noOverflow:document.documentElement.scrollWidth<=innerWidth};
  }""")
  print(f'Confirmed-scope geometry {width}px: {measured}',flush=True)

  # WCAG contrast pilot: computed colors, not screenshots or an AA certificate.
  # Reduced motion removes transitions so both sampled states are settled.
  p.emulate_media(reduced_motion='reduce')
  p.mouse.move(0,0)
  def ratio_sample():
   return chips.first.evaluate("""el=>{
     const style=getComputedStyle(el), parent=getComputedStyle(el.parentElement);
     const lightness=color=>{
       const rgb=color.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(Number).map(x=>x/255)
         .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
       return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
     };
     const ratio=(x,y)=>(Math.max(lightness(x),lightness(y))+.05)/(Math.min(lightness(x),lightness(y))+.05);
     return {text:style.color,fill:style.backgroundColor,border:style.borderTopColor,surface:parent.backgroundColor,
       borderFill:ratio(style.borderTopColor,style.backgroundColor),borderSurface:ratio(style.borderTopColor,parent.backgroundColor),
       textFill:ratio(style.color,style.backgroundColor)};
   }""")
  normal=ratio_sample()
  chips.first.hover()
  assert chips.first.evaluate("(el)=>el.matches(':hover')")
  hover=ratio_sample()
  p.mouse.move(0,0)
  print(f'Confirmed-scope computed contrast {width}px: normal={normal}; hover={hover}',flush=True)
  measured['contrastPass']=all(x['borderFill']>=3 and x['borderSurface']>=3 and x['textFill']>=4.5 for x in (normal,hover))
  assert measured['fits'] and measured['moreBelow'] and measured['noOverflow'],(width,measured)
  chips.first.focus()
  assert chips.first.evaluate('(el)=>el===document.activeElement')
  chips.first.press('Enter')
  assert p.locator('#raw').evaluate('(el)=>el.selectionEnd>el.selectionStart')
  metrics.append(measured)
  con.close()
 # Three short evidence chips must use fewer than three stacked rows.
 assert all(m['rows']<=2 for m in metrics),metrics
 assert all(m['contrastPass'] for m in metrics),metrics

def assert_commercial_stages(browser):
 for width in (360,1280):
  con=browser.new_context(viewport={'width':width,'height':800})
  p=con.new_page()
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  p.locator('#raw').fill('Build a dashboard showing sales and revenue. Use data from CSV files. Deliver by January 10, 2027. Dashboard acceptance: display at least 10 rows.')
  p.locator('#run').click()
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  region=p.get_by_role('region',name='Commercial decisions',exact=True)
  expect(region.locator('[data-stage="quote"] summary')).to_have_text('Before quoting · No detected blocker — review required')
  expect(region.locator('[data-stage="start"] summary')).to_have_text('Before starting work · Needs decision')
  expect(region.locator('[data-stage="delivery"] summary')).to_have_text('Before verifying delivery · No detected blocker — review required')
  start=region.locator('[data-stage="start"]')
  start.locator('summary').press('Enter')
  expect(start).to_have_attribute('open','')
  expect(start).to_contain_text('Name who owns this deliverable')
  expect(start).to_contain_text('Obtain explicit approval')
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  p.reload()
  source='Build a website. Add login. Login depends on security review. Add notifications. Notifications depend on login.'
  p.locator('#raw').fill(source)
  p.locator('#run').click()
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  region=p.get_by_role('region',name='Commercial decisions',exact=True)
  start=region.locator('[data-stage="start"]')
  expect(start.locator('summary')).to_have_text('Before starting work · Blocked')
  start.locator('summary').press('Enter')
  quote='Login depends on security review'
  gate=start.get_by_role('button',name=f'Show source for Before starting work / Login — prerequisites: {quote} (character {source.index(quote)+1})',exact=True)
  expect(gate).to_have_count(1)
  gate.press('Enter')
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Login depends on security review'
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  assert not errors,errors
  con.close()
 print('PASS: distinct commercial stages and source evidence at 360px and desktop.')

with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 assert_compact_confirmed_scope(b)
 assert_commercial_stages(b)
 for width in (360,1280):
  con=b.new_context(viewport={'width':width,'height':800},permissions=['clipboard-read','clipboard-write']);p=con.new_page()
  errors=[];traffic=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:traffic.append((r.method,r.url)))
  p.goto(url)
  p.locator('#raw').fill('Do not overwrite this request.')
  p.once('dialog',lambda d:d.dismiss())
  p.locator('#quick-demo').click()
  assert p.locator('#raw').input_value()=='Do not overwrite this request.'
  p.reload()
  p.locator('#quick-demo').focus()
  p.keyboard.press('Enter')
  expect(p.locator('#facts')).to_contain_text('Outbound email · Excluded')
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  expect(p.get_by_role('region',name='Scope safety summary')).to_contain_text('source-linked findings')
  assert p.locator('#panel').evaluate('(el)=>el===document.activeElement')
  p.reload()
  p.locator('#run').click();expect(p.locator('#msg')).to_contain_text('Enter a project request')
  p.locator('#examples').select_option(label='Clinic: email restriction')
  assert 'Collect name and email' in p.locator('#raw').input_value()
  p.locator('#run').click();expect(p.locator('#facts')).to_contain_text('Contact fields · Required')
  expect(p.locator('#facts')).to_contain_text('Outbound email · Excluded')
  expect(p.locator('#facts')).to_contain_text('Reminder channel')
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  p.get_by_role('button',name='Contact fields · Required · name',exact=False).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Collect name and email'
  p.get_by_role('radio',name='Checklist',exact=True).click();assert '[ ] Outbound email' not in p.locator('#out').input_value()
  p.locator('#out').fill('Edited checklist for the judge')
  p.locator('#copy').click();expect(p.locator('#status')).to_contain_text('Copied')
  assert 'Edited checklist for the judge' in p.evaluate('navigator.clipboard.readText()')
  p.locator('#all').click();expect(p.locator('#status')).to_contain_text('Copied')
  assert 'Edited checklist for the judge' in p.evaluate('navigator.clipboard.readText()')
  p.locator('#reset').click()
  assert 'Edited checklist for the judge' not in p.locator('#out').input_value()
  assert '[ ]' in p.locator('#out').input_value()
  p.locator('#copy').click()
  assert p.evaluate('navigator.clipboard.readText()') == p.locator('#out').input_value()
  assert p.evaluate('document.documentElement.scrollWidth')==width
  p.reload()
  p.locator('#raw').fill('Build a modern website. Add a contact form and checkout. Add login, a dashboard and a blog.')
  p.locator('#run').click()
  p.get_by_role('radio',name='Questions',exact=True).click()
  questions=p.locator('#out').input_value()
  assert len(questions.splitlines())>5,questions
  p.locator('#out').fill(questions+'\nFinal question: confirm the handoff owner.')
  p.locator('#all').click()
  expect(p.locator('#status')).to_contain_text('Copied')
  copied=p.evaluate('navigator.clipboard.readText()')
  assert questions.splitlines()[5] in copied and 'Final question: confirm the handoff owner.' in copied
  p.reload();assert p.locator('#raw').input_value()==''
  assert all(method=='GET' and u.startswith(url+'/') for method,u in traffic),traffic
  assert p.evaluate('localStorage.length + sessionStorage.length')==0
  assert not errors,errors
  p.locator('#examples').select_option(label='Clinic: email restriction');p.locator('#run').click()
  p.get_by_role('radio',name='Brief',exact=True).click()
  concise=p.locator('#out').input_value()
  expect(p.locator('#detailed-output')).to_be_hidden()
  p.locator('#output-evidence summary').click()
  detail=p.locator('#detailed-output').input_value()
  assert len(concise.split())<len(detail.split())*0.75
  assert 'Explainable acceptance readiness' in detail and 'Explainable acceptance readiness' not in concise
  p.locator('#copy-detail').click()
  expect(p.locator('#status')).to_contain_text('Copied')
  assert p.evaluate('navigator.clipboard.readText()')==detail
  p.locator('#out').fill('Manual copy preserves this changed brief.')
  assert p.locator('#detailed-output').input_value()==detail
  p.locator('#output-evidence summary').click()
  p.evaluate("Object.defineProperty(navigator.clipboard,'writeText',{value:async()=>{throw Error('Denied in test')}});document.execCommand=()=>false")
  p.locator('#all').click();expect(p.locator('#manual-copy')).to_be_visible()
  assert 'Manual copy preserves this changed brief.' in p.locator('#manual-text').input_value()
  p.locator('#manual-close').click();expect(p.locator('#manual-copy')).to_be_hidden()
  expect(p.locator('#manual-text')).to_have_value('')
  p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
  assert 'Manual copy preserves this changed brief.' in p.locator('#printout').text_content()
  p.evaluate("window.dispatchEvent(new Event('afterprint'))")
  assert p.locator('#printout').text_content()==''

  if width==1280:
   p.get_by_role('radio',name='Findings',exact=True).click()
   p.screenshot(path='briefready-judge.png',full_page=True)
  p.reload()
  p.locator('#raw').fill('Build an appointment page. Send reminders via email. Do not send email.')
  p.locator('#run').click()
  expect(p.locator('#facts')).to_contain_text('Reminder channel')
  p.get_by_role('radio',name='Questions',exact=True).click()
  assert 'Which channel is permitted?' in p.locator('#out').input_value()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  assert '[ ] Reminders' not in p.locator('#out').input_value()
  p.reload()
  p.locator('#raw').fill('Build a website. Collect phone numbers. Send reminders via SMS. Never send SMS.')
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  expect(p.get_by_role('button',name='Outbound SMS · Excluded',exact=False)).to_be_visible()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  p.get_by_role('button',name='Outbound SMS · Excluded',exact=False).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Never send SMS'
  p.get_by_role('radio',name='Questions',exact=True).click()
  assert 'Which channel is permitted?' in p.locator('#out').input_value()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  checklist=p.locator('#out').input_value()
  assert '[ ] Contact fields — phone number' in checklist
  assert '[ ] Reminders' not in checklist
  assert 'Send reminders via SMS' in checklist
  p.locator('#all').click()
  expect(p.locator('#status')).to_contain_text('Copied')
  copied=p.evaluate('navigator.clipboard.readText()')
  assert 'Never send SMS' in copied and 'Send reminders via SMS' in copied
  for brief,question in [
   ('Build a booking page. Do not offer slots from 9 am to 5 pm. Receptionist confirms bookings.', 'Which time slots should be available?'),
   ('Add a contact form. For questions, contact client@example.com. Do not send submissions there.', 'where should submissions go?'),
   ('Add a contact form. Send submissions to intake@example.com.', 'Which fields should the form collect?'),
   ('Build a dashboard. Do not use sales numbers from CSV.', 'Which metrics and data sources should the dashboard use?')]:
   p.reload();p.locator('#raw').fill(brief);p.locator('#run').click()
   p.get_by_role('radio',name='Questions',exact=True).click()
   assert question in p.locator('#out').input_value()
  p.reload()
  p.locator('#raw').fill('Add a contact form. Record name. Never collect phone numbers.')
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  expect(p.get_by_role('button',name='Contact fields · Required · name',exact=False)).to_be_visible()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  expect(p.get_by_role('button',name='Contact fields · Excluded · phone number',exact=False)).to_be_visible()
  if width==1280: p.screenshot(path='briefready-judge.png',full_page=True)
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  p.get_by_role('button',name='Contact fields · Excluded · phone number',exact=False).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Never collect phone numbers'
  p.get_by_role('radio',name='Questions',exact=True).click()
  assert 'Where should form submissions go?' in p.locator('#out').input_value()
  assert 'conflicts' not in p.locator('#out').input_value()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  assert '[ ] Contact fields — name' in p.locator('#out').input_value()
  assert '[ ] Contact fields — phone number' not in p.locator('#out').input_value()
  assert p.evaluate('document.documentElement.scrollWidth')==width
  assert not errors,errors
  p.reload()
  brief='Build a quote request page for solar installation. The installer must approve quotes before they reach the customer. Do not accept payments.'
  p.locator('#raw').fill(brief)
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  p.get_by_role('button',name='Approval · Constraint',exact=False).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='The installer must approve quotes before they reach the customer'
  p.get_by_role('radio',name='Checklist',exact=True).click()
  checklist=p.locator('#out').input_value()
  assert '[ ] Build quote request page' in checklist and '[ ] Support payments' not in checklist
  p.locator('#out').fill(checklist+'\n[ ] Finalize pricing with client')
  p.locator('#all').click()
  expect(p.locator('#status')).to_contain_text('Copied')
  copied=p.evaluate('navigator.clipboard.readText()')
  assert brief in copied and '[ ] Finalize pricing with client' in copied
  assert not errors,errors
  p.reload()
  p.locator('#raw').fill('A migration status page is required. The draft must be approved by the release coordinator before publication.')
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  expect(p.get_by_role('button',name='Approval · Constraint',exact=False)).to_be_visible()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  assert '[ ] Build migration status page' in p.locator('#out').input_value()
  assert not errors,errors
  p.reload()
  p.locator('#quick-demo').click()
  group=p.get_by_role('radiogroup',name='Review sections')
  f=group.get_by_role('radio',name='Findings')
  expect(f).to_have_attribute('aria-checked','true')
  f.focus()
  p.keyboard.press('ArrowRight')
  brief=group.get_by_role('radio',name='Brief')
  expect(brief).to_be_focused()
  expect(brief).to_have_attribute('aria-checked','true')
  expect(p.locator('#out')).to_have_attribute('aria-label','Edit Brief')
  p.keyboard.press('End')
  expect(group.get_by_role('radio',name='Questions')).to_have_attribute('aria-checked','true')
  p.keyboard.press('Home')
  expect(f).to_have_attribute('aria-checked','true')
  assert p.evaluate('document.documentElement.scrollWidth')==width
  assert not errors,errors

  p.reload()
  p.locator('#raw').fill('Build an appointment page. Send reminders via email. Do not send email. No payments.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip).to_contain_text('Confirmed scope')
  expect(strip).to_contain_text('Reminder delivery')
  expect(strip).to_contain_text('Which channel is permitted?')
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  proof=strip.get_by_role('region',name='Scope safety summary')
  expect(proof.locator('.proof-metric').filter(has_text='excluded').locator('strong')).to_have_text('1')
  expect(proof).to_contain_text('needs decision')
  expect(proof).to_contain_text('source-linked findings')
  expect(proof).to_contain_text('Guardrail active')
  expect(strip.get_by_role('button',name='Show source: Booking',exact=True)).to_be_visible()
  for quote in ('Send reminders via email','Do not send email'):
   strip.get_by_role('button',name='Show source: '+quote,exact=True).click()
   assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')==quote
  strip.get_by_role('button',name='Open client questions',exact=True).click()
  expect(p.locator('#out')).to_have_value(re.compile('Which channel is permitted'))
  p.reload()
  p.locator('#raw').fill('Build a website. Add a contact form.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip.get_by_role('button',name='Show source: Website',exact=True)).to_be_visible()
  expect(strip.get_by_role('button',name='Show source: Contact form',exact=True)).to_be_visible()
  expect(strip).to_contain_text('No specific blocker detected.')
  assert p.evaluate('document.documentElement.scrollWidth')==width
  p.reload()
  p.locator('#raw').fill('Build a dashboard. Import existing records only after approval.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip.get_by_role('button',name='Show source: Dashboard',exact=True)).to_be_visible()
  expect(strip).to_contain_text('Who provides the required approval')
  strip.get_by_role('button',name='Show source: Import existing records only after approval',exact=True).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Import existing records only after approval'
  # Fault injection: failed draft regeneration must preserve the prior review.
  p.reload()
  p.locator('#raw').fill('Build a website. Add a contact form.')
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  hold=p.get_by_role('button',name='Hold Website',exact=True)
  expect(hold).to_be_visible()
  p.evaluate("() => { window.savedReview=review; review=()=>{throw Error('Injected failure')}; }")
  hold.click()
  expect(p.locator('#status')).to_contain_text('previous review is unchanged')
  expect(hold).to_be_visible()
  p.evaluate("() => { review=window.savedReview; delete window.savedReview; }")
  hold.click()
  resume=p.get_by_role('button',name='Resume Website',exact=True)
  expect(resume).to_be_focused()
  p.keyboard.press('Enter')
  expect(hold).to_be_focused()
  assert 'Restored to the checklist.' in p.locator('#status').text_content()
  assert not errors,errors
  p.reload()
  p.locator('#raw').fill('Build a website. Launch date must be May 6. Launch date must be May 23.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip).to_contain_text('Which launch date applies?')
  # Release dates hold the milestone, never independent implementation.
  expect(strip).to_contain_text('Affected: Launch')
  expect(strip.get_by_role('button',name='Show source: Website',exact=True)).to_be_visible()
  expect(strip.get_by_role('button',name='Revise launch date',exact=True)).to_be_visible()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  checklist=p.locator('#out').input_value()
  assert '[ ] Build the website' in checklist and 'Launch (on hold)' in checklist
  assert not any(line.startswith('[ ]') and 'launch' in line.lower() for line in checklist.splitlines())
  p.get_by_role('radio',name='Findings',exact=True).click()
  for q in ('Launch date must be May 6','Launch date must be May 23'):
   strip.get_by_role('button',name='Show source: '+q,exact=True).click()
   assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')==q
  p.reload()
  p.locator('#raw').fill('Build a website. The compliance lead needs to approve the form before launch.')
  p.locator('#run').click()
  if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
  expect(p.get_by_role('button',name='Approval · Constraint',exact=False)).to_be_visible()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  scoped=p.locator('#out').input_value().lower()
  assert '[ ] build the website' in scoped and not any('form' in line for line in scoped.splitlines() if line.startswith('[ ]'))
  for exclusion,conflict in [('Do not take card payments on the portal.',False),('Do not build the portal.',True)]:
   p.reload()
   p.locator('#raw').fill('Build a membership portal. '+exclusion)
   p.locator('#run').click()
   if conflict:
    expect(p.locator('#facts')).to_contain_text('Which version applies?')
   else:
    if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
    expect(p.get_by_role('button',name='App · Required',exact=False)).to_be_visible()
    if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
    expect(p.get_by_role('button',name='Payments · Excluded',exact=False)).to_be_visible()
    p.get_by_role('radio',name='Checklist',exact=True).click()
    assert '[ ] Build the portal' in p.locator('#out').input_value()
  # Accessibility regression checks at both viewport sizes.
  p.reload()
  p.keyboard.press('Tab')
  expect(p.locator('.skip-link')).to_be_focused()
  p.keyboard.press('Enter')
  expect(p.locator('#raw')).to_be_focused()
  p.locator('#raw').fill('x'*8001)
  p.locator('#run').click()
  expect(p.locator('#raw')).to_be_focused()
  expect(p.locator('#raw')).to_have_attribute('aria-invalid','true')
  p.locator('#raw').fill('Build a website.')
  p.locator('#run').click()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  p.locator('#out').fill('Edited accessible checklist')
  expect(p.get_by_role('radio',name='Checklist (edited draft)',exact=True)).to_be_visible()
  p.locator('#reset').click()
  expect(p.get_by_role('radio',name='Checklist',exact=True)).to_be_visible()
  p.emulate_media(reduced_motion='reduce',forced_colors='active')
  p.locator('#copy').focus()
  p.keyboard.press('Tab')
  p.keyboard.press('Shift+Tab')
  expect(p.locator('#copy')).to_be_focused()
  assert p.locator('#copy').evaluate("(el)=>parseFloat(getComputedStyle(el).outlineWidth)>=2")
  assert p.evaluate('document.documentElement.scrollWidth')==width
  assert not errors,errors
  p.reload()
  p.locator('#raw').fill('Set up a weekly PDF report from our Excel sales sheet. Send it to the finance team every Monday at 9 am. The controller must approve the report before it is sent. Do not upload it to the client portal.')
  p.locator('#run').click()
  for label,quote in [('Report recipient','the finance team'),('Report schedule','every Monday at 9 am')]:
   if p.locator('#findings-details').get_attribute('open') is None: p.locator('#findings-details > summary').click()
   p.get_by_role('button',name=label+' · Constraint',exact=False).click()
   assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')==quote
  p.get_by_role('radio',name='Questions',exact=True).click()
  assert 'delivery date' not in p.locator('#out').input_value()
  p.get_by_role('radio',name='Checklist',exact=True).click()
  for quote in ('the finance team','every Monday at 9 am'):
   assert quote in p.locator('#out').input_value()
  p.locator('#all').click()
  expect(p.locator('#status')).to_contain_text('Copied')
  assert 'every Monday at 9 am' in p.evaluate('navigator.clipboard.readText()')
  p.reload()
  p.locator('#raw').fill('Build a website. Add checkout pending legal approval.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip).to_contain_text('Payments')
  expect(strip).to_contain_text('Who must approve')
  expect(strip).to_contain_text('approval prerequisite')
  strip.get_by_role('button',name='Show source: Add checkout pending legal approval',exact=True).click()
  assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Add checkout pending legal approval'
  strip.get_by_role('button',name='Open client questions').click()
  expect(p.locator('#out')).to_be_focused()
  assert 'Who must approve' in p.locator('#out').input_value()
  assert not errors,errors
  # WCAG reflow proxy: 320 CSS pixels, including generated results.
  p.set_viewport_size({'width':320,'height':800})
  assert p.evaluate('document.documentElement.scrollWidth')<=320
  p.locator('#help-btn').click()
  expect(p.get_by_role('dialog',name='How it works')).to_be_visible()
  p.keyboard.press('Escape')
  expect(p.get_by_role('dialog',name='How it works')).not_to_be_visible()
  expect(p.locator('#help-btn')).to_be_focused()
  for source,question in [('Create a PDF report.','Which data source should the report use?'),('Build a website. Create a PDF report from Excel.','Who will provide the text, images and other content?')]:
   p.reload()
   p.locator('#raw').fill(source)
   p.locator('#run').click()
   p.get_by_role('radio',name='Questions',exact=True).click()
   assert question in p.locator('#out').input_value()
  p.reload()
  p.locator('#raw').fill('Set up a weekly PDF report from our Excel sales sheet. Send it to the finance team every Monday at 9 am. The controller must approve the report before it is sent. Do not upload it to the client portal.')
  p.locator('#run').click()
  p.get_by_role('radio',name='Questions',exact=True).click()
  assert 'text, images' not in p.locator('#out').input_value() and 'data source' not in p.locator('#out').input_value()
  p.reload()
  p.locator('#raw').fill('Build a website. Add checkout. Checkout only after legal approval. Create a weekly PDF report.')
  p.locator('#run').click()
  p.get_by_role('radio',name='Questions',exact=True).click()
  questions=p.locator('#out').input_value()
  assert questions.count('Who must approve payments')==1
  assert 'where should that approval be recorded?' in questions
  assert 'Who provides the required approval' not in questions
  assert 'Which data source should the report use?' in questions
  p.get_by_role('radio',name='Checklist',exact=True).click()
  checklist=p.locator('#out').input_value()
  assert not any('checkout' in line.lower() for line in checklist.splitlines() if line.startswith('[ ]'))
  assert not errors,errors
  p.reload()
  launch='Final launch is 2027-05-06'
  copy='Our marketing team will supply required website copy on 2027-05-08'
  p.locator('#raw').fill(f'Build a website. {launch}. {copy}.')
  p.locator('#run').click()
  strip=p.get_by_role('region',name='Start here')
  expect(strip).to_contain_text('Required content arrives after launch')
  for quote in (launch,copy):
   strip.get_by_role('button',name='Show source: '+quote,exact=True).click()
   assert p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')==quote
  p.get_by_role('radio',name='Checklist',exact=True).click()
  # Round 3 requires the affected website release task to remain on hold.
  assert '[ ] Build the website' not in p.locator('#out').input_value()
  assert not errors,errors
  p.reload()
  p.locator('#raw').fill('Build a website.\nNo login.')
  p.locator('#run').click()
  scope=p.get_by_role('region',name='Start here')
  trigger=scope.get_by_role('button',name='Show source: Website',exact=True)
  trigger.focus()
  p.keyboard.press('Enter')
  expect(p.locator('#raw')).to_be_focused()
  expect(p.locator('#evidence-quote')).to_have_text('website')
  expect(p.locator('#evidence-location')).to_have_text('Line 1')
  expect(p.locator('#raw')).to_have_attribute('aria-describedby',re.compile('evidence-quote'))
  p.keyboard.press('Escape')
  expect(trigger).to_be_focused()
  trigger.press('Enter')
  p.locator('#back-result').focus()
  p.keyboard.press('Enter')
  expect(trigger).to_be_focused()
  assert not errors,errors
  # Exercise the new dependency-impact interface, including evidence and non-mutation.
  p.reload()
  chain='Add payments. Add booking. Add notifications. No payments. Booking depends on payments. Notifications depend on booking.'
  p.locator('#raw').fill(chain)
  p.locator('#run').click()
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  impact=p.locator('details.dependency-graph').filter(has=p.locator('summary',has_text='Requirement change impact')).first
  impact.locator('summary').first.click()
  group=impact.locator('details').filter(has=p.locator('summary',has_text='Payments')).first
  group.locator('summary').first.click()
  expect(group).to_contain_text('Payments → Booking → Notifications')
  expect(group).to_contain_text('Booking depends on payments')
  expect(group).to_contain_text('Notifications depend on booking')
  expect(p.locator('#raw')).to_have_value(chain)
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  assert not errors,errors
  # Counterfactual impact must expose indirect consequences without changing the original.
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  p.get_by_text('Simulate a scope change',exact=True).click()
  p.get_by_role('textbox',name='Hypothetical client request').fill('Add payments. Add booking. Add notifications. Booking depends on payments. Notifications depend on booking.')
  p.get_by_role('button',name='Compare scope').click()
  expect(p.get_by_text('Downstream review recommended',exact=True)).to_be_visible()
  expect(p.get_by_text('Notifications: Payments → Booking → Notifications',exact=True)).to_be_visible()
  expect(p.locator('#raw')).to_have_value(chain)
  assert not errors,errors
  # Requests must not persist across reloads.
  p.reload()
  expect(p.get_by_text('Draft options',exact=True)).to_have_count(0)
  assert p.evaluate("localStorage.getItem('briefready.recovery.v1')") is None
  # An older saved draft is migrated only on an explicit user action.
  key='briefready.recovery.v1'
  fixture='{"v":1,"raw":"Legacy draft evidence","reviewed":false,"drafts":[],"held":[]}'
  p.evaluate("([key, data]) => localStorage.setItem(key, data)", [key,fixture])
  p.reload()
  expect(p.get_by_text('Previously saved on this browser',exact=True)).to_be_visible()
  assert p.evaluate("(key) => localStorage.getItem(key)",key)==fixture
  p.get_by_text('Previously saved on this browser',exact=True).click()
  p.locator('#raw').fill('A new request that must remain unchanged.')
  with p.expect_download() as event:
   p.get_by_role('button',name='Download saved copy',exact=True).click()
  assert event.value.suggested_filename=='BriefReady-saved-copy.json'
  assert event.value.path().read_text(encoding='utf-8')==fixture
  assert p.evaluate("(key) => localStorage.getItem(key)",key)==fixture
  expect(p.locator('#raw')).to_have_value('A new request that must remain unchanged.')
  # Playwright dismisses dialogs by default; dismissal must keep the copy.
  p.get_by_role('button',name='Delete saved copy',exact=True).click()
  assert p.evaluate("(key) => localStorage.getItem(key)",key)==fixture
  p.once('dialog', lambda d: d.accept())
  p.get_by_role('button',name='Delete saved copy',exact=True).click()
  expect(p.get_by_text('Previously saved on this browser',exact=True)).to_have_count(0)
  assert p.evaluate("(key) => localStorage.getItem(key)",key) is None

  assert not errors,errors
  # Security and innovation regression: hypothetical scope must never mutate evidence.
  import hashlib
  p.reload()
  source='Build a website. No payments. Contact alice@example.com. password=ExampleSecret123. Bearer abcdefghijklmnop.\nAuthorization: Basic ZmFrZTpmYWtl\npassphrase: synthetic pass phrase\nBuild an independent report.'
  p.locator('#raw').fill(source)
  p.locator('#run').click()
  expect(p.get_by_label('Implementation readiness',exact=True)).to_be_visible()
  if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
  p.get_by_text('Simulate a scope change',exact=True).click()
  p.get_by_role('textbox',name='Hypothetical client request').fill('Build a website. Add payments.')
  p.get_by_role('button',name='Compare scope').click()
  expect(p.get_by_text('Payments: EXCLUDED → CONFIRMED',exact=True)).to_be_visible()
  expect(p.locator('#raw')).to_have_value(source)
  with p.expect_download() as event:
   p.get_by_role('button',name='Redacted export + fingerprint').click()
  exported=event.value.path().read_text(encoding='utf-8')
  clean,digest=exported.rsplit('\n\nSHA-256 of redacted review (UTF-8): ',1)
  assert hashlib.sha256(clean.encode()).hexdigest()==digest.strip()
  assert all(secret not in exported for secret in ['alice@example.com','ExampleSecret123','abcdefghijklmnop','ZmFrZTpmYWtl','synthetic pass phrase'])
  assert 'Build an independent report.' in clean
  assert not errors,errors
  con.close()
 print('PASS: 360px and desktop; empty input, classification, exact quote selection, edited clipboard, reload, storage and no outbound requests.')

 # Dedicated mobile contexts: touch, mobile viewport and device user agent.
 for engine,device in [(b,'Pixel 7'),(w.webkit.launch(),'iPhone 13')]:
  con=engine.new_context(**w.devices[device])
  p=con.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  # Verify actual touch event delivery rather than engine-specific navigator metadata.
  p.evaluate("window.qaTouchSeen=false; document.addEventListener('touchstart',()=>window.qaTouchSeen=true,{once:true})")
  source='Build a website. Add a contact form. Do not accept payments.'
  p.locator('#raw').tap()
  assert p.evaluate('window.qaTouchSeen'),device
  p.locator('#raw').fill(source)
  p.locator('#run').tap()
  expect(p.locator('#facts')).to_contain_text('Payments')
  p.get_by_role('radio',name='Checklist',exact=True).tap()
  assert '[ ] Support payments' not in p.locator('#out').input_value()
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  original=p.viewport_size
  p.set_viewport_size({'width':original['height'],'height':original['width']})
  expect(p.locator('#raw')).to_have_value(source)
  assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  p.set_viewport_size(original)
  p.evaluate("Object.defineProperty(navigator.clipboard,'writeText',{value:async()=>{throw Error('Denied in test')}});document.execCommand=()=>false")
  p.locator('#all').tap()
  expect(p.locator('#manual-copy')).to_be_visible()
  assert p.locator('#manual-text').input_value()
  p.locator('#manual-close').tap()
  assert not errors,errors
  con.close()
 print('PASS: Chromium and WebKit mobile touch profiles, rotation resize and denied clipboard fallback.')
