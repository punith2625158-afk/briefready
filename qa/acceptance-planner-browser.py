"""Acceptance planner UI lifecycle; no fabricated delivery verification."""
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import re, os, json
from pathlib import Path
server=None
url=os.environ.get('BRIEFREADY_TEST_URL')
if not url:
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='dist'))
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as w:
  for engine in (w.chromium,w.webkit):
   browser=engine.launch()
   for width in (360,1280):
    context=browser.new_context(viewport={'width':width,'height':850},accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    response=page.goto(url)
    assert response and response.ok
    page.locator('#raw').fill('Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows.')
    page.locator('#run').click()
    analysis=page.locator('#analysis-details')
    def open_analysis():
     if analysis.get_attribute('open') is None: analysis.locator(':scope > summary').click()
    open_analysis()
    group=page.locator('details.workflow-deliverables').filter(has=page.locator('summary',has_text=re.compile(r'^Dashboard ·')))
    group.locator(':scope > summary').click()
    planner=group.locator('details').filter(has=page.locator('summary',has_text='Acceptance test planner'))
    planner.locator(':scope > summary').click()
    row=planner.locator('.readiness-row').filter(has_text='Expected:')
    expect(row).to_have_count(1)
    actual=row.get_by_label('Observed result',exact=True)
    evidence=row.get_by_label('Supporting evidence or observation',exact=True)
    actual.fill('19.5')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(evidence).to_be_focused()
    evidence.fill('Example observation entered by tester')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(actual).to_be_focused()
    expect(actual).to_have_attribute('aria-invalid','true')
    expect(row.get_by_role('status')).to_contain_text('whole number')
    actual.fill('19')
    evidence.fill('Example observation entered by tester')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(row.get_by_role('status')).to_contain_text('outside numerical threshold')
    actual.fill('20')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(row.get_by_role('status')).to_contain_text('meets numerical threshold')
    # Unrecorded edits must not be silently dropped by a backup.
    actual.fill('21')
    expect(row.get_by_role('status')).to_contain_text('Unrecorded changes')
    expect(row.get_by_role('status')).not_to_contain_text('meets numerical threshold')
    planner.locator(':scope > summary').click()
    group.locator(':scope > summary').click()
    page.get_by_role('radio',name='Checklist',exact=True).click()
    page.locator('#save-session').click()
    expect(page.locator('#review-file-error')).to_contain_text('Record or discard unrecorded acceptance inputs')
    expect(page.get_by_role('radio',name='Findings',exact=True)).to_be_checked()
    expect(actual).to_be_focused()
    expect(actual).to_be_visible()
    expect(actual).to_have_value('21')
    row.get_by_role('button',name='Discard unrecorded changes',exact=True).click()
    expect(actual).to_have_value('20')
    expect(row.get_by_role('status')).to_contain_text('meets numerical threshold')
    with page.expect_download() as download:
     page.locator('#save-session').click()
    saved=download.value.path()
    page.reload()
    expect(page.locator('#raw')).to_have_value('')
    page.locator('#load-session').set_input_files(saved)
    open_analysis()
    expect(group).to_be_visible()
    group.locator(':scope > summary').click()
    planner.locator(':scope > summary').click()
    expect(actual).to_have_value('20')
    expect(evidence).to_have_value('Example observation entered by tester')
    expect(row.get_by_role('status')).to_contain_text('meets numerical threshold')
    # Corrupted imports must not replace a valid current workspace.
    valid=json.loads(Path(saved).read_text(encoding='utf-8'))
    page.on('dialog',lambda dialog:dialog.accept())
    for label,mutate in (
     ('invalid measurement',lambda records:records[0].update(actual='not a number')),
     ('blank proof',lambda records:records[0].update(evidence='   ')),
     ('duplicate',lambda records:records.append(dict(records[0],actual='19'))),
    ):
     broken=json.loads(json.dumps(valid))
     mutate(broken['acceptanceRecords'])
     page.locator('#load-session').set_input_files({'name':'corrupt-review.json','mimeType':'application/json','buffer':json.dumps(broken).encode()})
     expect(page.locator('#review-file-error')).to_contain_text('Invalid acceptance observations')
     expect(actual).to_have_value('20')
     expect(evidence).to_have_value('Example observation entered by tester')
     expect(row.get_by_role('status')).to_contain_text('meets numerical threshold')
    row.get_by_role('button',name='Remove recorded observation',exact=True).click()
    expect(row.get_by_role('status')).to_have_text('Not tested')
    expect(actual).to_have_value('')
    expect(evidence).to_have_value('')
    actual.fill('20')
    evidence.fill('Prior observation; must become stale')
    row.get_by_role('button',name='Record observation',exact=True).click()
    page.get_by_role('button',name='Record a client reply',exact=True).click()
    page.locator('#reply-mode').select_option('clause')
    select=page.locator('#replace-clause')
    choices=select.locator('option').all()
    match=[o for o in choices if 'Dashboard acceptance: display at least 20 rows' in o.inner_text()]
    assert len(match)==1
    select.select_option(value=match[0].get_attribute('value'))
    page.locator('#reply-text').fill('Dashboard acceptance: display at least 30 rows.')
    page.locator('#preview-reply').click()
    page.get_by_role('button',name='Accept reply',exact=True).click()
    open_analysis()
    if group.get_attribute('open') is None: group.locator(':scope > summary').click()
    if planner.get_attribute('open') is None: planner.locator(':scope > summary').click()
    expect(row).to_contain_text('Expected: >= 30 rows')
    expect(row.get_by_role('status')).to_have_text('Not tested')
    expect(actual).to_have_value('')
    # Retired observations must survive export/restore, but never reappear as current.
    history=page.locator('details.readiness-inputs').filter(has=page.locator('summary',has_text=re.compile(r'^Historical acceptance observations')))
    history.locator(':scope > summary').click()
    expect(history).to_contain_text('Prior observation; must become stale')
    expect(history).to_contain_text('cannot verify current scope')
    with page.expect_download() as archive_download:
     page.locator('#save-session').click()
    archive_path=archive_download.value.path()
    archive_data=json.loads(Path(archive_path).read_text(encoding='utf-8'))
    assert archive_data['acceptanceRecords']==[]
    assert len(archive_data['acceptanceArchive'])==1
    page.reload()
    page.locator('#load-session').set_input_files(archive_path)
    open_analysis()
    expect(history).to_be_visible()
    history.locator(':scope > summary').click()
    expect(history).to_contain_text('Prior observation; must become stale')
    page.get_by_role('button',name='Record a client reply',exact=True).click()
    page.locator('#undo-reply').click()
    open_analysis()
    if group.get_attribute('open') is None: group.locator(':scope > summary').click()
    if planner.get_attribute('open') is None: planner.locator(':scope > summary').click()
    expect(row).to_contain_text('Expected: >= 20 rows')
    expect(row.get_by_role('status')).to_have_text('Not tested')
    expect(actual).to_have_value('')
    # The short judge example must work in production, including the count boundary.
    page.reload()
    page.locator('#examples').select_option(label='Inventory: excluded login and 30-row minimum')
    page.locator('#run').click()
    strip=page.get_by_role('region',name='Start here')
    expect(strip).to_contain_text('Login is excluded.')
    expect(strip).to_contain_text('Affected: Search')
    open_analysis()
    group.locator(':scope > summary').click()
    planner.locator(':scope > summary').click()
    expect(row).to_contain_text('Expected: >= 30 rows')
    evidence.fill('Illustrative count in a sample export')
    for count,outcome in [('29','outside numerical threshold'),('30','meets numerical threshold')]:
     actual.fill(count)
     row.get_by_role('button',name='Record observation',exact=True).click()
     expect(row.get_by_role('status')).to_contain_text(outcome)
    # A threshold is not proof of a triggered behavior, and impossible counts
    # must never be presented as ready for a numerical observation.
    for phrase,reason in (
     ('display less than 0 rows','A non-negative measurement cannot be strictly below zero'),
     ('reject requests containing more than 20 rows','Verify the triggering condition and the resulting behavior separately'),
     ('display exactly -1 rows','Confirm a supported unit and numerical precision'),
    ):
     page.reload()
     page.locator('#raw').fill('Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: '+phrase+'.')
     page.locator('#run').click()
     open_analysis()
     group.locator(':scope > summary').click()
     planner.locator(':scope > summary').click()
     clarification=planner.locator('.readiness-row').filter(has_text=phrase)
     expect(clarification).to_have_count(1)
     expect(clarification).to_contain_text('Needs clarification')
     expect(clarification).to_contain_text(reason)
     expect(clarification.get_by_role('button',name='Record observation',exact=True)).to_have_count(0)
     expect(clarification).not_to_contain_text('Illustrative boundary')
    assert not errors,errors
    context.close()
    print(f'PASS acceptance observation lifecycle {engine.name} {width}px')
   browser.close()
finally:
 if server: server.shutdown()
