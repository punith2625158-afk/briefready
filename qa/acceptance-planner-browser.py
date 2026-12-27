"""Acceptance planner UI lifecycle; no fabricated delivery verification."""
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import re
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as w:
  for engine in (w.chromium,w.webkit):
   browser=engine.launch()
   for width in (360,1280):
    context=browser.new_context(viewport={'width':width,'height':850})
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}')
    page.locator('#raw').fill('Build a dashboard. Dashboard owner: Alice. Dashboard acceptance: display at least 20 rows.')
    page.locator('#run').click()
    group=page.locator('details.workflow-deliverables').filter(has=page.locator('summary',has_text=re.compile(r'^Dashboard ·')))
    group.locator(':scope > summary').click()
    planner=group.locator('details').filter(has=page.locator('summary',has_text='Acceptance test planner'))
    planner.locator(':scope > summary').click()
    row=planner.locator('.readiness-row').filter(has_text='Expected:')
    expect(row).to_have_count(1)
    actual=row.get_by_label('Observed result',exact=True)
    evidence=row.get_by_label('Supporting evidence or observation',exact=True)
    actual.fill('19')
    evidence.fill('Example observation entered by tester')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(row.get_by_role('status')).to_contain_text('outside numerical threshold')
    actual.fill('20')
    row.get_by_role('button',name='Record observation',exact=True).click()
    expect(row.get_by_role('status')).to_contain_text('meets numerical threshold')
    row.get_by_role('button',name='Remove recorded observation',exact=True).click()
    expect(row.get_by_role('status')).to_have_text('Not tested')
    expect(actual).to_have_value('')
    expect(evidence).to_have_value('')
    assert not errors,errors
    context.close()
    print(f'PASS acceptance observation lifecycle {engine.name} {width}px')
   browser.close()
finally:
 server.shutdown()
