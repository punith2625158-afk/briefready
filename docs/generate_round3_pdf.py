from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from pathlib import Path
P=Path(__file__).with_name('BriefReady_Round3.pdf')
W,H=A4
c=canvas.Canvas(str(P),pagesize=A4)
c.setTitle('BriefReady - Final Product Report');c.setAuthor('Purushothaman R / Team Lion')
ink='#153044';muted='#536777';teal='#006D70';light='#EAF5F3';border='#D9E3E7';paper='#F7F9FA'
def color(x): return HexColor(x)
def rect(x,y,w,h,fill,stroke=None):
 c.setFillColor(color(fill));c.setStrokeColor(color(stroke or fill));c.roundRect(x,y,w,h,8,stroke=bool(stroke),fill=1)
def text(x,y,s,size=10,fill=ink,font='Helvetica'):
 c.setFont(font,size);c.setFillColor(color(fill));c.drawString(x,y,s)
def para(s,x,y,w=487,size=10.7,leading=15,fill=ink,bold=False):
 style=ParagraphStyle('p',fontName='Helvetica-Bold' if bold else 'Helvetica',fontSize=size,leading=leading,textColor=color(fill),alignment=TA_LEFT,spaceAfter=0)
 p=Paragraph(s,style);_,h=p.wrap(w,1000);p.drawOn(c,x,y-h);return y-h
def heading(k,title,page):
 c.setFillColor(color('#FFFFFF'));c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(color(teal));c.rect(0,H-8,W,8,fill=1,stroke=0)
 text(48,H-41,'BRIEFREADY  /  TEAM LION',10,teal,'Helvetica-Bold')
 text(48,H-73,k.upper(),10,muted,'Helvetica-Bold')
 text(48,H-106,title,25,ink,'Helvetica-Bold')
 c.setStrokeColor(color(border));c.line(48,42,W-48,42)
 text(48,25,'Purushothaman R  |  CodeUnited India 2026  |  Round 3',8.5,muted)
 c.setFont('Helvetica',8.5);c.setFillColor(color(muted));c.drawRightString(W-48,25,f'{page} / 5')
 return H-130
def h2(y,s):
 text(48,y,s,13,teal,'Helvetica-Bold');return y-8
def section(y,title,body):
 y=h2(y,title);y=para(body,48,y);return y-24
def card(y,title,body,h=72):
 rect(48,y-h,W-96,h,light)
 text(61,y-19,title,12,teal,'Helvetica-Bold')
 para(body,61,y-28,W-122,10,13)
 return y-h-10
def link(y,label,url):
 text(48,y,label,10,teal,'Helvetica-Bold');c.linkURL(url,(48,y-3,W-48,y+12),relative=0)
 y-=17;return para(url,48,y,W-96,9,12,muted)-14
def finish(): c.showPage()

y=heading('Final product','A safer client handoff',1)
y=para('BriefReady converts an English client request into an editable brief, checklist and adaptive client questions. It keeps the original evidence intact and prevents detected contradictions from silently becoming commitments.',48,y,499,13,19)-26
y=link(y,'Working product (Vercel primary)','https://briefready-team-lion.vercel.app/')
y=link(y,'Public source and reproducible tests','https://github.com/punith2625158-afk/briefready')
y=card(y,'01  Cross-clause conflict review','Exact quotations and affected tasks are visible. Permissions, dates, quantities and dependencies are reconciled without holding unrelated work.',74)
y=card(y,'02  Separate client reply history','Preview facts and checklist before applying a reply. The original remains immutable. Accept, reject, undo, save and restore.',74)
y=card(y,'03  Adaptive questions and deliverable readiness','Resolve critical risks first, then rank marginal decision coverage per effort. Record explicit owners and acceptance conditions, flag missing ones.',74)
y=section(y-6,'What changed since Round 2','No product-direction change. The browser-only deterministic NLP stack remains. The three improvements are the commitments on the Drive-submitted Round 2 report, page 3, plus readiness and launch/copy checks from the repository report, page 4.')
finish()

y=heading('Product journey','One workflow, no walkthrough needed',2)
y=para('Paste this request into the working product:',48,y,499,11,15)-12
rect(48,y-63,W-96,63,paper,border)
para('“Build a three-page website. Build a five-page website. Add a contact form.”',62,y-15,W-124,13,18,bold=True)
y-=78
steps=[
('Review','See both page-count clauses. The website is held; contact form remains active. Click either quote to locate its source.'),
('Preview a client reply','Open Add client reply, enter “Make it five pages.” and select Replace previous page count. Preview the changes without altering the checklist.'),
('Accept and clarify','Accept the reply. Website becomes active at five pages. The original stays unchanged. The next eligible question changes. Choose the content-owner question and enter “We will supply the copy and images.”'),
('Undo and hand off','Undo the answer to reopen that decision. Undo the accepted revision to restore the conflict. Edit, copy, print or export with reply history and source provenance.'),
('Restore on demand','Save the editable review JSON and reload. No automatic client text survives refresh. Restore the saved file when needed. Invalid imports leave the existing review intact.')]
for i,(a,b) in enumerate(steps,1):
 rect(48,y-27,27,27,teal);text(57,y-18,str(i),12,'#FFFFFF','Helvetica-Bold')
 text(88,y-7,a,12,ink,'Helvetica-Bold');end=para(b,88,y-17,W-136,10.4,14,muted)
 y=min(end-18,y-42)
y=section(y,'Readiness by deliverable','Explicit labels such as “Website input owner: marketing team” and “Website acceptance: contact page loads” attach to the task and travel through revisions and export. Missing values are marked for confirmation.')
finish()

y=heading('Engineering','Local, source-bound architecture',3)
y=para('HTML / CSS / JavaScript · static Vercel hosting · Node test runner · Python / Playwright · GitHub Actions. No model calls, training dataset, database, API key or external client-text processing.',48,y,499,11,15)-24
nodes=[('Immutable source + reply ledger','Original and separate reply message IDs; validated revision operations and exact UTF-16 offsets.'),('Effective source + bounded NLP','Local rules classify scoped requirements, constraints, exclusions, quantities, dates and permissions.'),('Conflict / dependency engine','Compatible bounds, paired evidence and explicit directed edges. Propagate holds; detect cycles.'),('One report per revision','Lifecycle projection, readiness, question ordering and consistent brief/checklist/questions.'),('Browser-controlled outputs','Editable drafts, text, copy, print, best-effort redaction/fingerprint and explicit editable JSON save.')]
for i,(title,body) in enumerate(nodes):
 rect(48,y-62,W-96,62,light if i%2==0 else paper,border)
 text(62,y-18,title,11,teal,'Helvetica-Bold');para(body,62,y-27,W-124,10.2,13)
 y-=72
 if i<len(nodes)-1:
  c.setStrokeColor(color(teal));c.line(W/2,y+10,W/2,y+1);c.line(W/2,y+1,W/2-4,y+5);c.line(W/2,y+1,W/2+4,y+5)
y=section(y,'Technical safeguards','A prerequisite mention alone does not authorize implementation. Preview checks version and exact evidence; replay validates replacement ranges. Untrusted text is rendered as text. CSP disallows connections. Client confirmation and review remain necessary.')
finish()

y=heading('Evidence','Tested behavior, measured trade-offs',4)
y=para('Candidate evidence is pinned to GitHub commit 0a27431a5b61c22c3b2d76a2a12987cf94be3bd9. Both candidate CI runs passed; the final packaged release has its own qualification. Counts below distinguish test kinds.',48,y,499,10.5,14)-16
for title,data in [('1,364 / 1,364','Integrated local Node test entries: 1,342 previous entries and 22 new Round 3 cases.'),('10,000 / 10,000','Separate generated expansion executions (9,400 distinct inputs); not an accuracy estimate.'),('4 / 4 contexts','New complete journey on Chromium and WebKit at 360 and 1280 px; original browser suite also passed.')]:
 y=card(y,title,data,58)
y=h2(y-6,'Frozen synthetic ordering experiment')
y=para('12 authored, disjoint scenario oracles frozen before implementation. Equal budgets: 5 turns / 6 effort units per case. Same eligible pool, fixed vs adaptive order. First-five lists and full traces are in qa/round3-ordering-results.json.',48,y,499,10,13)-14
rows=[('Measure','Fixed','Adaptive'),('Decisions covered','47 / 53','48 / 53'),('Effort units','63','68'),('Turns','46','47'),('Unresolved','6','5')]
for i,row in enumerate(rows):
 c.setFillColor(color(teal if i==0 else (paper if i%2 else '#FFFFFF')));c.rect(48,y-24,W-96,24,fill=1,stroke=0)
 for x,v in zip([60,330,440],row):text(x,y-16,v,10,'#FFFFFF' if i==0 else ink,'Helvetica-Bold' if i==0 else 'Helvetica')
 y-=24
y-=11
y=para('Coverage wins/ties/losses: 1/11/0. Adaptive covered one more decision but incurred five extra estimated effort units. No human-feedback or efficiency claim. Chromium synchronous UI generation p95: 3.4 ms baseline, 3.6 ms candidate (270 samples each, excluding paint/network).',48,y,499,10,13)-10
text(48,y,'CI: 51992540798 + 51992540768 | Reproduce from the README.',9,muted)
finish()

y=heading('Handoff','Limits, roadmap and ownership',5)
y=section(y,'Known product limits','English deterministic rules can miss implied intent, unfamiliar phrases, complex exceptions and ambiguous dates. Explicit clause replacement is required for revisions outside supported page counts. Low-risk linked responses may be recorded by the reviewer without semantic confirmation. Readiness is not legal authorization. Input: combined 8,000 UTF-16 units; 24 reply events. Redaction is best-effort. No independent user study, WCAG certification or penetration test is claimed.')
y=section(y,'30 days: validate with target users','Recruit freelancers for independent usability and blinded scope annotation. Measure false commitments, false holds, agreement and actual clarification effort. Improve the development set separately from frozen evaluation.')
y=section(y,'60 days: deepen language support','Handle richer multi-object scopes and temporal conditions. Add native-language-reviewed multilingual cases. Perform manual accessibility and security review.')
y=section(y,'90 days: accountable collaboration','Explore explicit opt-in encrypted persistence, multi-reviewer evidence and stronger audit trails. Keep browser-local use available without paid APIs.')
y=section(y,'Eligibility and baseline','Round 3: 26 Dec 2026 23:59 IST to 29 Dec 2026 23:59 IST. Work began after opening from baseline a7a5635b97667241a7d7b61729dac663275d42bd. The pre-opening experimental branch was preserved separately and is not part of this release.')
y=section(y,'Participant and contribution (for leader review)','Purushothaman R, Team Lion, VIT Vellore, Integrated M.Tech CSE (Data Science). Solo product owner and engineering lead: defined the product, clarified acceptance criteria and directed implementation and release review. ChatGPT/Codex provided substantial code, testing, deployment and documentation assistance. Leader must verify and express the certificate lines in his own words.')
finish();c.save()
print(P)
