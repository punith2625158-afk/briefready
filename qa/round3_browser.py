import os, tempfile, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('BRIEFREADY_TEST_URL',f'http://127.0.0.1:{server.server_port}').rstrip('/')
source='Build a three-page website. Build a five-page website. Add a contact form.'
def bakery_checks(b,engine,width,temp):
 # A small business owner revises scope. Use only visible controls and a real download.
 c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
 p=c.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(url)
 request="Hi! We need a website for our bakery. We don't need a blog, just a gallery. Thanks!"
 p.locator('#raw').fill(request)
 p.keyboard.press('Control+Enter')
 def checklist():
  p.get_by_role('radio',name='Checklist',exact=True).click()
  return p.locator('#out').input_value()
 def composer():
  if not p.locator('#client-workflow').evaluate('(e)=>e.open'):
   p.locator('#client-workflow summary').first.click()
 before=checklist()
 tasks=[line.lower() for line in before.splitlines() if line.startswith('[ ]')]
 assert any('gallery' in line for line in tasks) and not any('blog' in line for line in tasks),before
 assert 'Exclusions' in before and 'blog' in before.lower()
 composer()
 p.locator('#reply-text').fill('Please add a contact form.')
 p.locator('#preview-reply').press('Enter')
 expect(p.locator('#reply-preview')).to_be_visible()
 assert p.locator('#out').input_value()==before
 p.get_by_role('button',name='Accept reply',exact=True).click()
 expect(p.locator('#reply-error')).to_contain_text('Reply accepted')
 after=checklist()
 assert '[ ] Implement the contact form' in after and '[ ] Include gallery' in after,after
 with p.expect_download() as download:p.locator('#save-session').click()
 saved=Path(temp)/f'bakery-{engine.name}-{width}.json'
 download.value.save_as(saved)
 p.reload()
 expect(p.locator('#raw')).to_have_value('')
 p.locator('#load-session').set_input_files(saved)
 expect(p.locator('#raw')).to_have_value(request)
 assert checklist()==after
 composer()
 p.locator('#undo-reply').click()
 assert checklist()==before
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 c.close()
 print(f'PASS bakery scope, preview, acceptance, file restore and undo {engine.name} {width}px')

def revision_checks(b,engine,width,temp):
 # Real controls only. A fresh context per viewport has no login or browser state.
 c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
 p=c.new_page();errors=[];traffic=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:traffic.append((r.method,r.url,r.post_data)))
 p.goto(url)
 def key(button):
  p.get_by_role('button',name=button,exact=True).focus();p.keyboard.press('Enter')
 def tab(name):p.get_by_role('radio',name=name,exact=True).click()
 # Reproduce the production checklist failure with the keyboard shortcut.
 p.locator('#raw').fill('Build a dashboard. Only managers can export reports. Everyone can export reports.')
 p.keyboard.press('Control+Enter')
 tab('Checklist')
 checklist=p.locator('#out').input_value()
 assert [line for line in checklist.splitlines() if line.startswith('[ ]')]==['[ ] Create the dashboard'],checklist
 assert 'Only managers can export reports' in checklist and 'Everyone can export reports' in checklist
 assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
 p.reload()
 reply=p.locator('#reply-text');box=p.locator('#reply-preview');question=p.locator('#reply-question')
 p.locator('#raw').fill(source);p.keyboard.press('Control+Enter')
 key('Resolve page count')
 expect(reply).to_be_focused()
 expect(question).to_have_value('Pages')
 expect(p.locator('#reply-mode')).to_have_value('pages')
 reply.fill('Make it five pages.')
 key('Preview changes')
 expect(box).to_be_focused()
 expect(box).to_contain_text('Which 5 pages')
 # Filtering must neither extract again nor destroy the pending preview or disclosure.
 p.evaluate("""() => {window.originalStrip=document.querySelector('.first-action');window.calls=0;
 const fn=window.reviewProject;window.reviewProject=(...a)=>{window.calls++;return fn(...a)}}""")
 p.locator('#findings-details > summary').click()
 p.locator('.filters .unclear').click();p.locator('.filters .all').click()
 assert p.evaluate("window.calls===0 && window.originalStrip===document.querySelector('.first-action')")
 expect(box).to_be_visible()
 key('Accept reply')
 expect(p.locator('#reply-outcome')).to_contain_text('Which 5 pages')
 key('View updated checklist')
 expect(p.locator('#out')).to_be_focused()
 assert '[ ] Build the website (five pages)' in p.locator('#out').input_value()
 key('Answer next question')
 expect(question).to_have_value('Page names')
 reply.fill('Include Home, About, Services, Pricing and Contact pages.')
 key('Preview changes');key('Accept reply')
 expect(p.locator('#reply-outcome')).to_contain_text('target delivery date')
 p.locator('#reply-mode').select_option('pages');reply.fill('Make it seven pages.')
 key('Preview changes')
 expect(box).to_contain_text('Supersedes Pages from reply-1')
 expect(box).to_contain_text('Reopens: Page names')
 expect(box).to_contain_text('2 additional pages')
 # Editing a draft invalidates the preview. Saving restores intent but never auto-accepts.
 tab('Checklist')
 p.locator('#out').fill(p.locator('#out').input_value()+'\nAsk Sam at handoff@example.org')
 expect(box).to_be_hidden()
 expect(reply).to_have_value('Make it seven pages.')
 with p.expect_download() as dl:key('Save editable review file')
 saved=Path(temp)/f'pending-{engine.name}-{width}.json';dl.value.save_as(saved)
 invalid=json.loads(saved.read_text());invalid['pendingChoice']['mode']='invented'
 bad=Path(temp)/'bad-choice.json';bad.write_text(json.dumps(invalid))
 p.locator('#load-session').set_input_files(bad)
 expect(p.locator('#status')).to_contain_text('Invalid saved reply selection')
 expect(reply).to_have_value('Make it seven pages.')
 p.reload();expect(reply).to_have_value('')
 p.locator('#load-session').set_input_files(saved)
 expect(reply).to_have_value('Make it seven pages.')
 expect(p.locator('#reply-mode')).to_have_value('pages');expect(box).to_be_hidden()
 key('Preview changes');key('Accept reply')
 tab('Brief')
 active=p.locator('#out').input_value()
 assert 'seven pages' in active and 'five pages' not in active and 'Needs review · Page names' in active,active
 with p.expect_download() as dl:key('Redacted export + fingerprint')
 clean=Path(temp)/'revised.txt';dl.value.save_as(clean);handoff=clean.read_text()
 assert 'handoff@example.org' not in handoff and 'Archived manual drafts' in handoff
 assert 'SHA-256' in handoff and 'reply-3' in handoff
 key('Undo last accepted reply')
 tab('Brief')
 assert 'five pages' in p.locator('#out').input_value()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.reload();p.locator('#quick-launch-demo').focus();p.keyboard.press('Enter');key('Revise launch date')
 expect(p.locator('#reply-mode')).to_have_value('clause')
 clause=json.loads(p.locator('#replace-clause').input_value())
 assert clause['quote']=='Launch date must be January 4, 2027.',clause
 reply.fill('Launch date must be January 10, 2027.')
 key('Preview changes');expect(box).to_contain_text('Approved content is still required')
 layout=p.evaluate("""() => {
  const card=document.getElementById('client-workflow')
  return {width:innerWidth,document:document.documentElement.scrollWidth,
   card:card.clientWidth,content:card.scrollWidth,
   overflow:[...card.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0)
    .map(e=>[e.tagName,e.id,e.clientWidth,e.scrollWidth]).slice(0,12)}
 }""")
 assert layout['document']<=layout['width'],layout
 assert not errors,errors
 assert all(m=='GET' and u.startswith(url+'/') and body is None for m,u,body in traffic),traffic
 c.close()
 print(f'PASS revision integrity {engine.name} {width}px: keyboard, pending restore, stale answer, redaction, scoped date')

def channel_reply_checks(b,engine,width):
 c=b.new_context(viewport={'width':width,'height':850})
 p=c.new_page();p.goto(url)
 p.locator('#quick-demo').click()
 p.get_by_role('button',name='Record a client reply',exact=True).click()
 expect(p.locator('#reply-question')).to_have_value('Reminder channel')
 p.locator('#reply-text').fill('Send SMS reminders.')
 p.locator('#preview-reply').click()
 expect(p.locator('#reply-preview')).not_to_contain_text('Next question if accepted · Which channel is allowed for reminders?')
 p.get_by_role('button',name='Accept reply',exact=True).click()
 assert 'Reminder channel' not in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
 expect(p.locator('#facts')).to_contain_text('never send email')
 p.locator('#undo-reply').click()
 assert 'Reminder channel' in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
 c.close()
 print(f'PASS reminder channel answer and undo {engine.name} {width}px')

def recovery_checks(b,engine,temp):
 c=b.new_context(viewport={'width':1280,'height':850},accept_downloads=True)
 p=c.new_page();p.goto(url)
 guard=lambda: p.evaluate("!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
 p.locator('#raw').fill('Build a website. Add login.');p.locator('#run').click()
 expect(p.locator('#save-session')).to_be_visible()
 assert guard()
 with p.expect_download() as dl:p.locator('#download').click()
 assert guard(), 'plain text export is not an editable backup'
 choices={'accept':True}
 def dialog(d):
  if choices['accept']:d.accept()
  else:d.dismiss()
 p.on('dialog',dialog)
 for name in ('Brief','Checklist','Questions'):
  p.get_by_role('radio',name=name,exact=True).click()
  p.locator('#out').fill(('q\n'*100)+name)
 p.get_by_role('radio',name='Findings',exact=True).click()
 p.locator('#findings-details > summary').click()
 p.get_by_role('button',name='Hold Website',exact=True).first.click()
 p.get_by_role('button',name='Resume Website',exact=True).first.click()
 choices['accept']=False
 p.locator('#run').click()
 assert p.locator('#raw').evaluate('(e)=>e.readOnly')
 p.locator('#examples').select_option(label='Booking app')
 expect(p.locator('#raw')).to_have_value('Build a website. Add login.')
 with p.expect_download() as dl:p.locator('#save-session').click()
 saved=Path(temp)/f'archive-{engine.name}.json';dl.value.save_as(saved)
 data=json.loads(saved.read_text())
 assert len(data['draftArchive'])>=1 and 'q\nq\n' in ''.join(data['draftArchive'])
 expect(p.locator('#export-history-warning')).to_be_visible()
 assert not guard()
 # Import a valid long archived draft, past the former per-entry cap.
 data['draftArchive'].append('Archived manual draft: '+('x'*810000))
 saved.write_text(json.dumps(data))
 choices['accept']=True
 p.reload()
 p.locator('#load-session').set_input_files(saved)
 expect(p.locator('#status')).to_contain_text('Editable review restored')
 bad=Path(temp)/f'invalid-{engine.name}.json';bad.write_text('{}')
 p.locator('#load-session').set_input_files(bad)
 expect(p.locator('#review-file-error')).to_contain_text('Invalid editable review file')
 expect(p.locator('#raw')).to_have_value('Build a website. Add login.')
 with p.expect_download() as dl:p.locator('#save-session').click()
 restored=Path(temp)/f'restored-{engine.name}.json';dl.value.save_as(restored)
 assert json.loads(restored.read_text())['draftArchive']==data['draftArchive']
 p.reload()
 p.locator('#raw').fill('Build a three-page website. Build a five-page website. Send reminders.')
 p.locator('#run').click()
 expect(p.get_by_role('button',name='Resolve page count',exact=True)).to_be_visible()
 for width in (320,390,768,1024,1440):
  p.set_viewport_size({'width':width,'height':850})
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 c.close()
 print(f'PASS recovery, durable error, copy guard, conflict priority and reflow {engine.name}')

def strict_judge_checks(b,engine,temp):
 c=b.new_context(viewport={'width':360,'height':850},accept_downloads=True)
 p=c.new_page();p.goto(url)
 p.locator('#raw').fill('Build a website. Add search after login. Add a contact form.')
 p.locator('#run').click()
 p.get_by_role('radio',name='Checklist',exact=True).click()
 assert not any(line.startswith('[ ]') and 'search' in line.lower() for line in p.locator('#out').input_value().splitlines())
 draft=p.locator('#out')
 edited=draft.input_value()+'\n[ ] Mobile draft addition'
 draft.fill(edited)
 copy=p.locator('#copy')
 copy.scroll_into_view_if_needed()
 local_save=p.get_by_role('button',name='Save editable review',exact=True)
 assert abs(copy.bounding_box()['y']-local_save.bounding_box()['y'])<=100
 copy.focus()
 p.keyboard.press('Tab')
 expect(local_save).to_be_focused()
 with p.expect_download() as dl:p.keyboard.press('Enter')
 saved=Path(temp)/('local-mobile-save-'+engine.name+'.json')
 dl.value.save_as(saved)
 data=json.loads(saved.read_text())
 assert data['drafts'][2]==edited
 assert data['session']['original']=='Build a website. Add search after login. Add a contact form.'
 p.locator('#reset').click()
 p.get_by_role('radio',name='Findings',exact=True).click()
 p.get_by_role('button',name='Record a client reply',exact=True).click()
 expect(p.locator('#reply-question')).to_have_value('Login')
 p.locator('#reply-text').fill('Login already exists.')
 p.locator('#preview-reply').click()
 expect(p.locator('#reply-preview')).to_contain_text('Add search after its prerequisite is available')
 p.get_by_role('button',name='Accept reply',exact=True).click()
 p.get_by_role('button',name='View updated checklist',exact=True).click()
 assert '[ ] Add search after its prerequisite is available' in p.locator('#out').input_value()
 assert not any(line.startswith('[ ]') and 'login' in line.lower() for line in p.locator('#out').input_value().splitlines())
 p.locator('#undo-reply').click()
 assert 'Login' in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
 p.get_by_role('radio',name='Checklist',exact=True).click()
 assert not any(line.startswith('[ ]') and 'search' in line.lower() for line in p.locator('#out').input_value().splitlines())
 p.reload()
 p.locator('#raw').fill('Build a website. Login must not be added. Add login. Add search.')
 p.locator('#run').click()
 expect(p.locator('.first-action')).to_contain_text('Login must not be added')
 expect(p.locator('.first-action')).to_contain_text('Add login')
 p.get_by_role('radio',name='Checklist',exact=True).click()
 assert '[ ] Add search' in p.locator('#out').input_value()
 assert not any(line.startswith('[ ]') and 'login' in line.lower() for line in p.locator('#out').input_value().splitlines())
 p.reload()
 p.locator('#raw').fill('Build a booking app. Do not enable SMS. Enable SMS reminders.')
 p.locator('#run').click()
 expect(p.locator('.first-action')).to_contain_text('Do not enable SMS')
 expect(p.locator('.first-action')).to_contain_text('Enable SMS reminders')
 p.get_by_role('radio',name='Brief',exact=True).click()
 p.locator('#out').fill('{"api_key":"fake-secret-judging-only","mode":"demo"}')
 with p.expect_download() as dl:p.get_by_role('button',name='Redacted export + fingerprint',exact=True).click()
 saved=Path(temp)/f'strict-redaction-{engine.name}.txt';dl.value.save_as(saved)
 text=saved.read_text()
 assert 'fake-secret-judging-only' not in text and '"mode":"demo"' in text and 'SHA-256' in text
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
 c.close()
 print(f'PASS strict judge dependency, undo, passive conflict, SMS provenance and JSON redaction {engine.name} 360px')

def decision_checks(b,engine,width):
 c=b.new_context(viewport={'width':width,'height':850})
 p=c.new_page()
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 # Capture the exact clipboard payload without depending on OS permissions.
 p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.copied=t}}})")
 p.goto(url)
 p.locator('#examples').select_option(label='Dashboard: conflicting limits and owners')
 original=p.locator('#raw').input_value()
 p.locator('#run').press('Enter')
 def button(name):return p.get_by_role('button',name=name,exact=True)
 card=p.locator('.first-action-grid > div').last
 question=card.locator('p').first.inner_text()
 assert 'at least 20 rows' in question and 'at most 10 rows' in question
 expect(p.locator('.first-action-grid')).not_to_contain_text('No specific blocker')
 for limit in ['at least 20 rows','at most 10 rows']:
  quote='Dashboard acceptance: display '+limit
  button('Show source: '+quote).press('Enter')
  assert p.locator('#raw').evaluate('t=>t.value.slice(t.selectionStart,t.selectionEnd)')==quote
  p.locator('#raw').press('Escape')
  expect(button('Show source: '+quote)).to_be_focused()
 button('Copy this question').press('Enter')
 assert p.evaluate('window.copied')==question and 'Mira' not in question
 button('Jump to findings').press('Enter')
 expect(p.locator('.filters .all')).to_be_focused()
 p.locator('.filters .unclear').press('Enter')
 assert p.locator('#filtered-findings .fact').count()==4
 button('Back to summary').press('Enter')
 expect(p.locator('#panel')).to_be_focused()
 button('Record a client reply').press('Enter')
 pick=p.locator('#replace-clause')
 expect(pick).to_be_focused()
 pick.select_option(label='original · Dashboard acceptance: display at most 10 rows.')
 p.locator('#reply-text').fill('Dashboard acceptance: display at most 30 rows.')
 button('Preview changes').press('Enter')
 expect(p.locator('#reply-preview')).to_contain_text('Conflict cleared in this preview')
 expect(card).to_contain_text(question)
 button('Accept reply').press('Enter')
 expect(card).to_contain_text('Who is accountable')
 button('Copy this question').press('Enter')
 assert p.evaluate('window.copied')==card.locator('p').first.inner_text()
 assert p.locator('#raw').input_value()==original
 p.locator('#undo-reply').press('Enter')
 expect(card).to_contain_text(question)
 button('Open client questions').press('Enter')
 p.locator('#out').fill('Please confirm the new limit.')
 p.get_by_role('radio',name='Findings',exact=True).press('Enter')
 expect(button('Copy this question')).to_be_hidden()
 expect(card).to_contain_text('Questions edited')
 button('Open client questions').press('Enter')
 expect(p.locator('#out')).to_have_value('Please confirm the new limit.')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 c.close()
 print(f'PASS decision guidance {engine.name} {width}px — conflicting evidence, copy isolation, filters, correction, undo, draft safety')

def handoff_recovery_checks(b,engine,width,temp):
 # Unauthenticated reviewer: real controls, browser download events and faults.
 c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
 p=c.new_page();errors=[];traffic=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:traffic.append((r.method,r.url,r.post_data)))
 p.goto(url)
 original='Build a website. Add a contact form. No payments.'
 p.locator('#raw').fill(original);p.locator('#run').click()
 p.get_by_role('button',name='Record a client reply',exact=True).press('Enter')
 p.locator('#reply-text').fill('Maybe add a private blog.')
 p.locator('#preview-reply').press('Enter')
 p.get_by_role('button',name='Reject reply',exact=True).press('Enter')
 p.get_by_role('radio',name='Brief',exact=True).press('Enter')
 p.locator('#out').fill('PRIVATE EDIT FOR INTERNAL REVIEW')
 p.get_by_role('radio',name='Findings',exact=True).press('Enter')
 p.evaluate("""() => {window.handoffCopied='';Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async t=>{window.handoffCopied=t}})}""")
 handoff=p.locator('#client-handoff')
 # Two actions: open, copy. Neither requires assembling three internal drafts.
 handoff.press('Enter')
 modal=p.get_by_role('dialog',name='Client handoff')
 expect(modal).to_be_visible()
 expect(p.locator('#handoff-edits')).to_be_visible()
 preview=p.locator('#handoff-text').input_value()
 assert 'No payments' in preview and 'contact form' in preview.lower() and 'not approval' in preview
 assert 'PRIVATE EDIT' not in preview and 'private blog' not in preview
 assert 'Archived manual drafts' not in preview and 'Client reply evidence' not in preview
 p.locator('#handoff-copy').press('Enter')
 expect(p.locator('#handoff-status')).to_have_text('Copied to clipboard.')
 assert p.evaluate('window.handoffCopied')==preview
 p.evaluate("""Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw Error('Clipboard denied')}})""")
 p.locator('#handoff-copy').press('Enter')
 expect(p.locator('#handoff-status')).to_contain_text('selected for you to copy manually')
 expect(p.locator('#handoff-text')).to_be_focused()
 assert p.locator('#handoff-text').evaluate('(x)=>x.selectionStart===0 && x.selectionEnd===x.value.length')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.keyboard.press('Escape')
 expect(modal).to_be_hidden();expect(handoff).to_be_focused()
 expect(p.locator('#handoff-text')).to_have_value('')
 p.get_by_role('radio',name='Brief (edited draft)',exact=True).press('Enter')
 expect(p.locator('#out')).to_have_value('PRIVATE EDIT FOR INTERNAL REVIEW')
 p.locator('#reply-text').fill('Client pending reply')
 # Inject failures in both URL creation and anchor activation. A failed export
 # must not acknowledge a backup, leave a live anchor, or change any user data.
 guard=lambda: p.evaluate("!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))")
 p.evaluate("""() => {
  window.exportOriginals={create:URL.createObjectURL, revoke:URL.revokeObjectURL, click:HTMLAnchorElement.prototype.click};
  window.revoked=[];URL.revokeObjectURL=u=>{window.revoked.push(u);window.exportOriginals.revoke.call(URL,u)};
  URL.createObjectURL=()=>{throw Error('Synthetic URL creation error')};
 }""")
 p.locator('#save-session').press('Enter')
 expect(p.locator('#review-file-error')).to_contain_text('Could not download')
 assert guard()
 assert p.locator('a[download]').count()==0
 p.evaluate("""() => {URL.createObjectURL=window.exportOriginals.create;
  HTMLAnchorElement.prototype.click=function(){if(this.download)throw Error('Synthetic download error');return window.exportOriginals.click.call(this)}}""")
 for button,expected in [('#download','Could not download the review'),('#save-session','Could not download the editable review'),('button:has-text("Redacted export + fingerprint")','Secure export failed')]:
  p.locator(button).press('Enter')
  expect(p.locator('#status')).to_contain_text(expected)
  assert p.locator('a[download]').count()==0
  assert guard()
  expect(p.locator('#reply-text')).to_have_value('Client pending reply')
  expect(p.locator('#out')).to_have_value('PRIVATE EDIT FOR INTERNAL REVIEW')
 assert p.evaluate('window.revoked.length')==3
 p.evaluate("""() => {HTMLAnchorElement.prototype.click=window.exportOriginals.click;URL.revokeObjectURL=window.exportOriginals.revoke}""")
 with p.expect_download() as dl:p.locator('#save-session').press('Enter')
 save=Path(temp)/f'handoff-{engine.name}-{width}.json';dl.value.save_as(save)
 data=json.loads(save.read_text())
 assert data['pendingText']=='Client pending reply' and data['drafts'][1]=='PRIVATE EDIT FOR INTERNAL REVIEW'
 assert not guard()
 with p.expect_download() as dl:p.locator('#download').press('Enter')
 text=Path(temp)/f'handoff-{engine.name}-{width}.txt';dl.value.save_as(text)
 assert 'PRIVATE EDIT FOR INTERNAL REVIEW' in text.read_text()
 with p.expect_download() as dl:p.get_by_role('button',name='Redacted export + fingerprint',exact=True).press('Enter')
 text=Path(temp)/f'handoff-redacted-{engine.name}-{width}.txt';dl.value.save_as(text)
 assert 'SHA-256 of redacted review' in text.read_text()
 # Control the actual File.text promise. If a new edit occurs while a restore
 # is reading, no confirmation or replacement can silently overwrite it.
 p.evaluate("""() => {const original=File.prototype.text;
  window.releaseRead=null;File.prototype.text=function(){const f=this;
   if(f.name.startsWith('slow-'))return new Promise((resolve,reject)=>{window.releaseRead=()=>original.call(f).then(resolve,reject)});
   return original.call(f)
  }
 }""")
 slow=Path(temp)/f'slow-{engine.name}-{width}.json';slow.write_text(save.read_text())
 p.locator('#load-session').set_input_files(slow)
 p.wait_for_function('typeof window.releaseRead==="function"')
 p.locator('#out').fill('NEWER UNSAVED EDIT')
 p.evaluate('window.releaseRead()')
 expect(p.locator('#review-file-error')).to_contain_text('Your workspace changed')
 expect(p.locator('#out')).to_have_value('NEWER UNSAVED EDIT')
 # Newer file selection supersedes the first read, not vice versa.
 p.evaluate('window.releaseRead=null')
 p.locator('#load-session').set_input_files(slow)
 p.wait_for_function('typeof window.releaseRead==="function"')
 data['drafts'][1]='NEWEST SAVED EDIT'
 newest=Path(temp)/f'newest-{engine.name}-{width}.json';newest.write_text(json.dumps(data))
 dialogs=[]
 def confirm_replace(d):
  dialogs.append(d.message);d.accept()
 p.on('dialog',confirm_replace)
 p.locator('#load-session').set_input_files(newest)
 expect(p.locator('#status')).to_contain_text('Editable review restored')
 p.get_by_role('radio',name='Brief',exact=True).press('Enter')
 expect(p.locator('#out')).to_have_value('NEWEST SAVED EDIT')
 p.evaluate('window.releaseRead()')
 p.wait_for_timeout(100)
 expect(p.locator('#out')).to_have_value('NEWEST SAVED EDIT')
 assert len(dialogs)==1,dialogs
 assert not errors,errors
 assert all(m=='GET' and u.startswith(url+'/') and body is None for m,u,body in traffic),traffic
 print(f'PASS client handoff and fault recovery {engine.name} {width}px: two actions, private history excluded, keyboard/manual copy, 4 export faults, successful retry, superseded file reads',flush=True)
 c.close()

def compact_review_checks(b,engine,width):
 c=b.new_context(viewport={'width':width,'height':850})
 p=c.new_page()
 p.goto(url)
 p.locator('#examples').select_option(label='Inventory: excluded login and 30-row minimum')
 p.locator('#run').click()
 analysis=p.locator('#analysis-details')
 findings=p.locator('#findings-details')
 expect(analysis.locator(':scope > summary')).to_be_visible()
 expect(findings.locator(':scope > summary')).to_be_visible()
 assert analysis.get_attribute('open') is None
 assert findings.get_attribute('open') is None
 expect(p.locator('.first-action-grid')).to_contain_text('Affected: Search')
 expect(p.locator('.first-action-grid')).to_contain_text('Login is excluded')
 expect(p.get_by_role('button',name='Record a client reply',exact=True)).to_be_visible()
 expect(p.get_by_role('button',name='Copy this question',exact=True)).to_be_visible()
 expect(p.locator('#filtered-findings .filters')).to_be_hidden()
 expect(p.get_by_role('region',name='Implementation readiness')).to_be_hidden()
 summary=analysis.locator(':scope > summary')
 expect(summary).to_contain_text('4/10 checks met')
 summary.press('Enter')
 expect(p.get_by_role('region',name='Implementation readiness')).to_be_visible()
 expect(p.get_by_text('Requirement change impact',exact=True)).to_be_visible()
 summary.press('Enter')
 expect(p.get_by_role('region',name='Implementation readiness')).to_be_hidden()
 p.get_by_role('button',name='Jump to findings',exact=True).press('Enter')
 expect(p.locator('.filters .all')).to_be_focused()
 p.locator('.filters .unclear').press('Enter')
 findings.locator(':scope > summary').press('Enter')
 expect(p.locator('.first-action-grid')).to_be_visible()
 p.get_by_role('button',name='Jump to findings',exact=True).press('Enter')
 expect(p.locator('.filters .unclear')).to_be_focused()
 p.locator('.filters .all').press('Enter')
 expect(p.get_by_role('button',name='Hold Dashboard',exact=True)).to_be_visible()
 p.get_by_role('button',name='Hold Dashboard',exact=True).press('Enter')
 expect(p.get_by_role('button',name='Resume Dashboard',exact=True)).to_be_focused()
 p.get_by_role('button',name='Resume Dashboard',exact=True).press('Enter')
 expect(p.get_by_role('button',name='Hold Dashboard',exact=True)).to_be_focused()
 p.get_by_role('button',name='Back to summary',exact=True).press('Enter')
 assert findings.get_attribute('open') is None
 expect(p.locator('#panel')).to_be_focused()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 c.close()
 print(f'PASS compact review, keyboard disclosure and hold/resume focus {engine.name} {width}px',flush=True)

def shop_recovery(browser,engine,width,temp):
 c=browser.new_context(viewport={'width':width,'height':800},accept_downloads=True)
 p=c.new_page()
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.goto(url)
 shop='I need a small online shop with product search and checkout. Checkout requires login, but login must not be included. The dashboard must display at least 50 rows and at most 20 rows. Include a contact form. Deliver within 30 days. Keep the budget under ₹50,000.'
 p.locator('#raw').fill(shop)
 p.keyboard.press('Control+Enter')
 start=p.locator('.first-action-grid')
 expect(start).to_contain_text('Login is excluded')
 expect(start).to_contain_text('Checkout requires login')
 expect(start).to_contain_text('Contact form')
 expect(start.locator(':scope > div').first).not_to_contain_text('Payments')
 p.get_by_role('button',name='Record a client reply',exact=True).press('Enter')
 p.locator('#reply-mode').select_option('multiple')
 expect(p.locator('#reply-guidance')).to_contain_text('2 to 12')
 p.locator('#reply-text').fill('Use guest checkout instead of login. Dashboard should show at most 50 rows.')
 options=p.locator('#multiple-list input')
 options.nth(1).press('Space')
 p.locator('#preview-reply').press('Enter')
 expect(p.locator('#reply-error')).to_contain_text('2 to 12')
 options.nth(2).press('Space')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 password='example local backup 1234'
 p.locator('#protect-save').press('Enter')
 p.locator('#file-pass').fill(password)
 p.locator('#file-repeat').fill('wrong')
 p.locator('#lock-ok').click()
 expect(p.locator('#lock-error')).to_contain_text('differ')
 p.locator('#file-repeat').fill(password)
 with p.expect_download() as download:p.locator('#lock-ok').press('Enter')
 backup=Path(temp)/'shop.brlocked'
 download.value.save_as(backup)
 data=backup.read_bytes()
 assert data.startswith(b'BRLOCK01') and b'checkout' not in data and password.encode() not in data
 p.locator('#reply-text').fill('Keep this pending reply.')
 for key in ['incorrect password',password]:
  p.locator('#load-session').set_input_files(backup)
  p.locator('#file-pass').fill(key)
  p.locator('#lock-ok').press('Enter')
  if key!=password:
   expect(p.locator('#review-file-error')).to_contain_text('Unable to unlock')
   expect(p.locator('#reply-text')).to_have_value('Keep this pending reply.')
 expect(p.locator('#reply-text')).to_have_value('Use guest checkout instead of login. Dashboard should show at most 50 rows.')
 expect(p.locator('#reply-mode')).to_have_value('multiple')
 expect(p.locator('#multiple-list input:checked')).to_have_count(2)
 p.locator('#preview-reply').press('Enter')
 expect(p.locator('#reply-preview')).to_contain_text('Supersede original')
 p.get_by_role('button',name='Accept reply',exact=True).press('Enter')
 expect(p.locator('#history-count')).to_contain_text('1 active')
 expect(start.locator(':scope > div').first).to_contain_text('Payments')
 p.locator('#undo-reply').press('Enter')
 expect(p.locator('#history-count')).to_contain_text('0 active')
 expect(start).to_contain_text('Login is excluded')
 expect(p.locator('#raw')).to_have_value(shop)
 assert not errors,errors
 c.close()
 print('PASS checkout, multi-sentence preview, encrypted restore, failed unlock and undo',engine.name,width,flush=True)

with sync_playwright() as w, tempfile.TemporaryDirectory() as temp:
 for engine in (w.chromium,w.webkit):
  b=engine.launch()
  for width in (360,1280):
   c=b.new_context(viewport={'width':width,'height':850},accept_downloads=True)
   p=c.new_page();errors=[];traffic=[]
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('request',lambda r:traffic.append((r.method,r.url,r.post_data)))
   # Simulate storage unavailable; explicit download/restore must still work.
   p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage')}});Object.defineProperty(window,'sessionStorage',{get(){throw new Error('blocked storage')}})")
   p.goto(url);p.locator('#run').click()
   expect(p.locator('#msg')).to_contain_text('Enter a project request')
   p.locator('#raw').fill(source);p.locator('#run').focus();p.keyboard.press('Enter')
   expect(p.locator('#facts')).to_contain_text('Page counts')
   expect(p.locator('#export-history-warning')).to_be_hidden()
   p.locator('#analysis-details > summary').click()
   p.get_by_text('Requirement states',exact=True).click()
   expect(p.locator('.first-action')).to_contain_text('Preview and accept a client reply')
   p.get_by_text('Requirement states',exact=True).click()
   p.get_by_role('radio',name='Checklist',exact=True).click()
   before=p.locator('#out').input_value()
   assert '[ ] Build the website' not in before and '[ ] Implement the contact form' in before,before
   p.locator('#client-workflow summary').first.click()
   p.locator('#reply-text').fill('Make it five pages.')
   p.locator('#reply-mode').select_option('pages');p.locator('#preview-reply').click()
   expect(p.locator('#reply-preview')).to_contain_text('Before:')
   expect(p.locator('#reply-preview')).to_contain_text('After:')
   assert p.locator('#out').input_value()==before
   p.get_by_role('button',name='Accept reply',exact=True).click()
   expect(p.locator('#reply-error')).to_contain_text('Reply accepted')
   expect(p.locator('#raw')).to_have_value(source)
   p.get_by_role('radio',name='Checklist',exact=True).click()
   after=p.locator('#out').input_value()
   assert '[ ] Build the website (five pages)' in after,after
   p.get_by_role('radio',name='Findings',exact=True).click()
   p.locator('#findings-details > summary').click()
   p.get_by_role('button',name='Pages · Constraint',exact=False).first.click()
   expect(p.locator('#evidence-location')).to_contain_text('reply-1')
   p.locator('#reply-text').fill('Make it five pages.');p.locator('#preview-reply').click()
   expect(p.locator('#reply-error')).to_contain_text('already')
   p.locator('#reply-text').fill('We will supply the copy and images.')
   # Link answer to current eligible question, then undo independently.
   p.locator('#reply-question').select_option('Content owner')
   p.locator('#preview-reply').click();p.get_by_role('button',name='Accept reply',exact=True).click()
   assert 'Content owner' not in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
   p.locator('#undo-reply').click()
   assert 'Content owner' in p.locator('#reply-question option').evaluate_all('(xs)=>xs.map(x=>x.value)')
   p.locator('#reply-text').fill('Maybe add a blog.')
   p.locator('#preview-reply').click();p.get_by_role('button',name='Reject reply',exact=True).click()
   p.locator('#reply-history summary').click()
   expect(p.locator('#reply-history-list')).to_contain_text('rejected')
   expect(p.locator('#reply-history-list')).to_contain_text('undone')
   # The full review is not just the current client-facing brief: expose this
   # before clipboard, text or print actions can share rejected/undone material.
   disclosure=p.locator('#export-history-warning')
   expect(disclosure).to_be_visible()
   expect(disclosure).to_contain_text('rejected and undone replies')
   expect(disclosure).to_contain_text('archived drafts')
   expect(p.get_by_role('button',name='Redacted export + fingerprint',exact=True)).to_have_attribute('aria-describedby','export-history-warning')
   for control in ('all','download','print-review'):
    expect(p.locator('#'+control)).to_have_attribute('aria-describedby','export-history-warning')
   with p.expect_download() as event:p.locator('#save-session').click()
   saved=Path(temp)/f'{engine.name}-{width}.json';event.value.save_as(saved)
   assert json.loads(saved.read_text())['session']['original']==source
   p.reload();expect(p.locator('#raw')).to_have_value('')
   p.locator('#load-session').set_input_files(saved)
   expect(p.locator('#raw')).to_have_value(source)
   p.get_by_role('radio',name='Checklist',exact=True).click()
   assert '[ ] Build the website (five pages)' in p.locator('#out').input_value()
   p.locator('#client-workflow summary').first.click() if not p.locator('#client-workflow').evaluate('(e)=>e.open') else None
   p.locator('#undo-reply').click()
   p.get_by_role('radio',name='Checklist',exact=True).click()
   assert '[ ] Build the website' not in p.locator('#out').input_value()
   with p.expect_download() as event:p.locator('#download').click()
   exported=Path(temp)/'export.txt';event.value.save_as(exported)
   content=exported.read_text();assert source in content and 'reply-1' in content and 'undone' in content
   assert 'Maybe add a blog.' in content and 'rejected' in content
   expect(p.locator('#export-history-warning')).to_be_visible()
   bad=Path(temp)/'bad.json';bad.write_text('{"format":"briefready-review-v1"}')
   p.locator('#load-session').set_input_files(bad);expect(p.locator('#status')).to_contain_text('Invalid')
   assert p.locator('#raw').input_value()==source
   assert p.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   assert not errors,errors
   assert all(m=='GET' and u.startswith(url+'/') and body is None for m,u,body in traffic),traffic
   c.close()
   print(f'PASS {engine.name} {width}px: conflict, preview, accept, source, answer, duplicate, reject, undo, save/restore, invalid import, export, blocked storage, local traffic')
   shop_recovery(b,engine,width,temp)
   compact_review_checks(b,engine,width)
   decision_checks(b,engine,width)
   bakery_checks(b,engine,width,temp)
   revision_checks(b,engine,width,temp)
   channel_reply_checks(b,engine,width)
   handoff_recovery_checks(b,engine,width,temp)
  recovery_checks(b,engine,temp)
  strict_judge_checks(b,engine,temp)
  b.close()
 # Verify public submission destinations from a fresh, unauthenticated session.
 if os.environ.get('BRIEFREADY_TEST_URL'):
  assert url=='https://briefready-team-lion.vercel.app'
  import hashlib
  b=w.chromium.launch()
  c=b.new_context()
  assert c.cookies()==[]
  page=c.new_page()
  assert page.goto(url,wait_until='domcontentloaded').ok
  links=page.locator('footer a').evaluate_all('(nodes)=>nodes.map(n=>n.href)')
  repo='https://github.com/punith2625158-afk/briefready'
  pdf=url+'/BriefReady_Round3.pdf'
  assert repo in links and pdf in links,links
  response=c.request.get(pdf)
  assert response.ok and response.headers.get('content-type','').startswith('application/pdf')
  data=response.body()
  assert data.startswith(b'%PDF-') and data==Path('docs/BriefReady_Round3.pdf').read_bytes()
  print('PASS anonymous public PDF bytes',hashlib.sha256(data).hexdigest())
  c.close()
  c=b.new_context()
  assert c.cookies()==[]
  page=c.new_page()
  response=page.goto(repo,wait_until='domcontentloaded')
  assert response and response.ok and page.url.rstrip('/')==repo,page.url
  expect(page.locator('body')).to_contain_text('BriefReady')
  expect(page.locator('body')).to_contain_text('Public')
  print('PASS anonymous public repository',repo)
  c.close();b.close()
