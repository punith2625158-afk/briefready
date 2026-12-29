"""Convergence hero: main ledger + scope/readiness evidence, real browser assertions."""
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import json,re,os
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=None
url=os.environ.get('BRIEFREADY_TEST_URL')
if url:
 assert url.rstrip('/') == 'https://briefready-team-lion.vercel.app', 'Unexpected public QA target'
else:
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
 Thread(target=s.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{s.server_port}'
def module_audit_cases(browser, width):
 cases=[
  ('Build a booking website for a dental clinic. Collect name and phone. Send appointment reminders. Do not send email. The website must go live only after approval of the final copy. Budget cannot exceed ₹40,000.',
   ['Build the website','Website launch requires approved copy','Launch — blocked','Website — needs clarification'], ['Website — blocked','Who must approve website before work starts']),
  ('Create a website. Budget up to $5,000. Budget at least $6,000.',
   ['Total budget limits disagree','Budget up to $5,000','Budget at least $6,000'], []),
  ('Build a booking app. Names must not be collected. Collect names and email.',
   ['Contact fields — email address','Contact fields · name — “Names must not be collected” [original:21–48] versus “Collect names and email” [original:50–73]'], ['Contact fields — name, email address']),
  ('Build a three-page website and a mobile app with five pages.',
   ['Build the website (three pages)','Build the mobile app (five pages)','three-page website','mobile app with five pages'], ['unassigned page counts']),
  ('Build a website. Budget must be at least ₹50,000. Budget cannot exceed ₹40,000. Add a contact form.',
   ['Total budget limits disagree','Budget cannot exceed ₹40,000','Blocked by critical decisions'], []),
  ('Build a customer portal. Do not store card numbers. Store transaction history.',
   ['Data storage — transaction history','Data storage · card numbers','classifier conflict records: 0'], ['affected Store','Status: Blocked by critical decisions']),
  ('Build a dashboard. Only managers may export CSV. Analysts may view data but must not export CSV. Add search.',
   ['Apply export permissions — Only managers may export CSV','Analysts may view data but must not export CSV','classifier conflict records: 0'], ['Export — blocked','Status: Blocked by critical decisions']),
  ('Build a three-page website and a mobile app. The website needs approval before launch. The app can launch independently. Do not launch the website until copy is approved.',
   ['Build the website','Build mobile app','Website launch requires approved copy','Launch (on hold)','classifier conflict records: 0'], ['affected Website'])
 ]
 for source,present,absent in cases:
  context=browser.new_context(viewport={'width':width,'height':850})
  page=context.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url);page.locator('#raw').fill(source);page.locator('#run').click()
  page.get_by_role('radio',name='Brief',exact=True).click()
  compact=page.locator('#out').input_value()
  expect(page.locator('#detailed-output')).to_be_hidden()
  page.locator('#output-evidence summary').click()
  text=page.locator('#detailed-output').input_value()
  assert len(compact.split()) < len(text.split()), (compact,text)
  for fragment in present:assert fragment in text,(fragment,text)
  for fragment in absent:assert fragment not in text,(fragment,text)
  assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  assert not errors,errors
  context.close()
 print(f'PASS module audit handoff: {len(cases)} cases at {width}px')

def scope_metadata_ui(browser,width):
 # A hypothetical metadata change must identify only affected dependency paths,
 # preserve the current source and leave the existing readiness unchanged.
 source='Build a three-page website. Add Search. Search depends on Website. Add notifications. Notifications depend on Search. Build a dashboard. Add export. Export depends on Dashboard.'
 context=browser.new_context(viewport={'width':width,'height':850})
 page=context.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url)
 page.locator('#raw').fill(source);page.locator('#run').click()
 page.locator('#analysis-details > summary').click()
 readiness=page.get_by_role('region',name='Implementation readiness',exact=True)
 original_readiness=readiness.inner_text()
 simulation=page.locator('details:not(#analysis-details)').filter(has=page.get_by_text('Simulate a scope change',exact=True)).first
 simulation.locator(':scope > summary').click()
 alternative=simulation.get_by_role('textbox',name='Hypothetical client request',exact=True)
 alternative.fill(source.replace('three-page','five-page'))
 simulation.get_by_role('button',name='Compare scope',exact=True).click()
 delta=simulation.locator(':scope > div[role=status]')
 for fragment in ('Pages · Website: EVIDENCE PRESENT → EVIDENCE PRESENT','three-page','five-page','Downstream review recommended','Search: Website → Search','Notifications: Website → Search → Notifications','Hypothetical only'):
  expect(delta).to_contain_text(fragment)
 expect(delta).not_to_contain_text('Export: Dashboard → Export')
 expect(page.locator('#raw')).to_have_value(source)
 assert readiness.inner_text()==original_readiness
 assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
 assert not errors,errors
 context.close()
 print(f'PASS scoped metadata hypothetical comparison and isolation at {width}px')

original='Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.'
with sync_playwright() as w:
 for engine in (w.chromium,w.webkit):
  b=engine.launch()
  for width in (360,1280):
   c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
   p=c.new_page();errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(url)
   assert p.locator('#load-session').bounding_box()['height'] >= 44
   p.locator('#quick-launch-demo').click()
   expect(p.locator('#raw')).to_have_value(original)
   strip=p.get_by_role('region',name='Start here',exact=True)
   expect(strip).to_contain_text('Launch precedes required approved content')
   # A judge must see meaningful action cards and have a touch-sized restore control.
   cards=p.locator('.first-action-grid > div')
   boxes=[cards.nth(i).bounding_box() for i in range(3)]
   grid=p.locator('.first-action-grid').bounding_box()
   assert boxes[0]['width'] >= grid['width']-2
   if width>=941:
    assert abs(boxes[1]['y']-boxes[2]['y'])<2
    assert boxes[1]['width']>=grid['width']*.45 and boxes[2]['width']>=grid['width']*.45
   else:
    assert boxes[1]['y']>boxes[0]['y'] and boxes[2]['y']>boxes[1]['y']

   visible=lambda: (len(strip.inner_text().split()),round(strip.bounding_box()['height']))
   collapsed=visible()
   p.locator('#analysis-details > summary').press('Enter')
   ready=p.get_by_role('region',name='Implementation readiness',exact=True)
   expect(ready).to_contain_text('blocked deliverable checks')
   expect(ready).to_contain_text('Blocking scope issues detected: 1')
   scope=p.locator('details.dependency-graph').filter(has=p.get_by_text('Evidence-backed scope issues',exact=False)).first
   blocked=ready.locator('details.workflow-deliverables').filter(has=p.locator('summary',has_text='Launch · Blocked'))
   assert not scope.evaluate('(el)=>el.open') and not blocked.evaluate('(el)=>el.open')
   expect(strip.get_by_role('button',name='Record a client reply',exact=True)).to_be_visible()
   scope.locator('summary').focus()
   p.keyboard.press('Enter')
   assert scope.evaluate('(el)=>el.open')
   blocked.locator(':scope > summary').click()
   assert blocked.evaluate('(el)=>el.open')
   expanded=visible()
   assert expanded[0]>collapsed[0] and expanded[1]>collapsed[1],(collapsed,expanded)
   quote='Priya will deliver approved page copy January 8, 2027'
   source=scope.get_by_role('button',name=re.compile(re.escape(quote))).first
   expect(source).to_be_visible()
   source.click()
   actual=p.locator('#raw').evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)')
   assert actual.rstrip('.')==quote,actual
   expect(ready).to_contain_text(quote)
   print(f'PASS disclosure {engine.name} {width}px: visible words {collapsed[0]} vs {expanded[0]}, height {collapsed[1]} vs {expanded[1]}px')
   original_readiness=ready.inner_text()
   simulation=p.locator('details:not(#analysis-details)').filter(has=p.get_by_text('Simulate a scope change',exact=True)).first
   simulation.locator(':scope > summary').focus();p.keyboard.press('Enter')
   manual=p.locator('details.manual-estimates')
   manual.locator('summary').focus();p.keyboard.press('Enter')
   calculate=manual.get_by_role('button',name='Calculate estimate difference',exact=True)
   result=manual.get_by_role('status')
   calculate.focus();p.keyboard.press('Enter')
   expect(result).to_contain_text('Enter at least one complete')
   cases=[
    (('0.01','0.02','7','12'),('+0.01 currency units','+5 days')),
    (('4.22','4.12','8','2'),('−0.10 currency units','−6 days')),
    (('1','1','4','4'),('0.00 currency units','0 days')),
    (('999999999.99','0','36500','0'),('−999999999.99 currency units','−36500 days')),
    (('1000000000','2','0','36501'),('Use nonnegative costs','Use a whole number')),
    (('1.001','2','-1','5'),('Use nonnegative costs','Use a whole number')),
    (('1','','',''),('Enter both estimates.',))
   ]
   for values,phrases in cases:
    for field,value in zip(manual.locator('input').all(),values):field.fill(value)
    calculate.click()
    for phrase in phrases:expect(result).to_contain_text(phrase)
   assert p.locator('#raw').input_value()==original
   assert ready.inner_text()==original_readiness
   assert p.evaluate('localStorage.length+sessionStorage.length')==0
   assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   strip.get_by_role('button',name='Record a client reply',exact=True).click()
   p.locator('#reply-mode').select_option('pages')
   p.locator('#reply-text').fill('Make it five pages.')
   p.locator('#preview-reply').click()
   delta=p.get_by_role('region',name='Generated checklist comparison',exact=True)
   expect(delta).to_contain_text('[ ] Build the website (three pages)')
   expect(delta).to_contain_text('[ ] Build the website (five pages)')
   expect(p.locator('#raw')).to_have_value(original)
   p.get_by_role('button',name='Reject reply',exact=True).click()
   p.locator('#reply-mode').select_option('pages')
   p.locator('#reply-text').fill('Make it five pages.')
   p.locator('#preview-reply').click();p.get_by_role('button',name='Accept reply',exact=True).click()
   p.locator('#reply-mode').select_option('clause')
   select=p.locator('#replace-clause')
   value=select.locator('option').filter(has_text='Launch date must be January 4, 2027.').get_attribute('value')
   select.select_option(value)
   p.locator('#reply-text').fill('Launch date must be January 10, 2027. Each page must have a unique title.')
   p.locator('#preview-reply').click()
   expect(p.locator('#reply-preview')).to_contain_text('Prior scope issue no longer detected: Launch precedes required approved content')
   expect(p.locator('#reply-preview')).to_contain_text('New detected scope issue: Approved content is still required')
   p.get_by_role('button',name='Accept reply',exact=True).click()
   expect(p.locator('#raw')).to_have_value(original)
   # The date revision leaves only the release blocked. Website development
   # must retain its independent prerequisite check as met.
   p.locator('#analysis-details > summary').click()
   readiness=p.get_by_role('region',name='Implementation readiness',exact=True)
   expect(readiness).to_contain_text('3 / 10 readiness checks met')
   expect(readiness).to_contain_text('Launch · Blocked · 0/5')
   expect(readiness).to_contain_text('Website · Needs clarification · 3/5')
   p.get_by_role('radio',name='Brief',exact=True).click()
   compact=p.locator('#out').input_value()
   assert 'five pages' in compact and 'January 10, 2027' in compact and 'January 4, 2027' not in compact,compact
   expect(p.locator('#detailed-output')).to_be_hidden()
   p.locator('#output-evidence summary').click()
   text=p.locator('#detailed-output').input_value()
   assert 'five pages' in text and 'January 10, 2027' in text and 'January 4, 2027' not in text and 'Approved content is still required' in text,text
   assert any(line.startswith('- Launch (on hold):') and line.endswith('acceptance to confirm') for line in text.splitlines()),text
   assert any(line.startswith('- Website (in scope):') and 'acceptance Each page must have a unique title [reply-3:' in line for line in text.splitlines()),text
   p.get_by_role('radio',name='Findings',exact=True).click()
   if p.locator('#analysis-details').get_attribute('open') is None: p.locator('#analysis-details > summary').click()
   recorded=p.locator('details:not(#analysis-details)').filter(has=p.get_by_text('Recorded input owner and acceptance wording by deliverable',exact=True))
   recorded.locator('summary').click()
   launch=recorded.locator('.readiness-row').filter(has=p.get_by_text('Launch · on hold',exact=True))
   website=recorded.locator('.readiness-row').filter(has=p.get_by_text('Website · in scope',exact=True))
   expect(launch).to_contain_text('Acceptance wording: Decision needed')
   expect(website).to_contain_text('Acceptance wording: Each page must have a unique title')
   p.locator('#undo-reply').click()
   p.get_by_role('radio',name='Brief',exact=True).click()
   assert 'January 4, 2027' in p.locator('#out').input_value()
   assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   assert not errors,errors
   c.close();print(f'PASS convergence {engine.name} {width}px')
   # Check the complete evidence chain by keyboard, including the middle
   # membership statement. Use a fresh context with a fictional request.
   privacy=b.new_page(viewport={'width':width,'height':850})
   privacy.goto(url)
   privacy.locator('#examples').select_option(label='Privacy: restricted customer export')
   privacy.locator('#run').click()
   panel=privacy.get_by_role('region',name='Start here',exact=True)
   expect(panel).to_contain_text('Restricted export of customer emails')
   for quote in ('Personal data must not be exported','Customer emails are personal data','Provide a CSV export of customer emails'):
    button=panel.get_by_role('button',name='Show source: '+quote,exact=True)
    button.focus()
    privacy.keyboard.press('Enter')
    assert privacy.locator('#raw').evaluate('(e)=>e.value.slice(e.selectionStart,e.selectionEnd)')==quote
   privacy.get_by_role('radio',name='Checklist',exact=True).click()
   actions=[x for x in privacy.locator('#out').input_value().splitlines() if x.startswith('[ ]')]
   assert any('dashboard' in x.lower() for x in actions) and not any('export' in x.lower() for x in actions),actions
   assert privacy.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   privacy.close()
   print(f'PASS privacy evidence and keyboard activation {engine.name} {width}px')
   module_audit_cases(b,width)
   scope_metadata_ui(b,width)
  b.close()
if s:s.shutdown()
