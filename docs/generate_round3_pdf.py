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
 c.setFont('Helvetica',8.5);c.setFillColor(color(muted));c.drawRightString(W-48,25,f'{page} / 6')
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
y=card(y,'03  Adaptive questions and deliverable readiness','Resolve critical risks first, then rank marginal decision coverage per effort. Show input providers separately from delivery accountability; flag missing or untestable acceptance and prerequisites.',74)
y=section(y-6,'What changed since Round 2','No product-direction change. The browser-only deterministic NLP stack remains. The three improvements map to the saved 20 Dec Round 2 report, page 3, and the repository report, page 4. Both independent final-window engineering lineages were consolidated; the experimental pre-opening branch was excluded.')
finish()

y=heading('Product journey','One workflow, no walkthrough needed',2)
y=para('Paste this request into the working product:',48,y,499,11,15)-12
rect(48,y-63,W-96,63,paper,border)
para('“Build a three-page website. Build a five-page website. Add a contact form.”',62,y-15,W-124,13,18,bold=True)
y-=78
steps=[
('Review','See both page-count clauses. The website is held; contact form remains active. Click either quote to locate its source.'),
('Preview a client reply','Choose Resolve page count and enter “Make it five pages.” Preview the changes without altering the checklist.'),
('Accept and clarify','Accept the reply. Website becomes active at five pages. The original stays unchanged. The next eligible question changes. Select Answer next question. Enter “Include Home, About, Services, Pricing and Contact pages.” Preview and accept.'),
('Undo and hand off','Undo the answer to reopen that decision. Undo the accepted revision to restore the conflict. Edit, copy, print or export with reply history and source provenance.'),
('Restore on demand','Save the editable review JSON and reload. No automatic client text survives refresh. Restore the saved file when needed. Invalid imports leave the existing review intact.')]
for i,(a,b) in enumerate(steps,1):
 rect(48,y-27,27,27,teal);text(57,y-18,str(i),12,'#FFFFFF','Helvetica-Bold')
 text(88,y-7,a,12,ink,'Helvetica-Bold');end=para(b,88,y-17,W-136,10.4,14,muted)
 y=min(end-18,y-42)
y=section(y-4,'Readiness by deliverable','Inspect five evidence-linked checks: scope, acceptance wording, testability, delivery accountability and prerequisites. A named input provider is separate from delivery accountability.')
finish()

y=heading('Release safety challenge','Plan without false approval',3)
y=para('Fictional request: Build a three-page website. Launch date must be January 4, 2027. Launch requires approved page copy from Priya. Priya will deliver approved page copy January 8, 2027.',48,y,499,11,15)-20
y=section(y,'1. Review the contradiction','Locate both date clauses and inspect the affected release blocker. Priya is a required input provider, not automatically the delivery owner.')
y=section(y,'2. Record a reviewed change','Replace the page count with five. Preview the old and proposed checklist before accepting. Next choose Revise launch date, check the January 4 clause and replace it with January 10 through a separately recorded client reply.')
y=section(y,'3. Keep the approval gate','The timing conflict disappears while the required approved copy remains outstanding. A changed launch date is not proof that the copy arrived. Original text and reviewed replies stay traceable.')
y=section(y,'4. Readiness and handoff','Record that each page must have a unique title. The system identifies testable acceptance wording and remaining open checks; coverage is not proof of execution. Copy the handoff or save editable JSON; undo restores prior active scope.')
y=card(y,'Before reviewed changes','Three pages, January 4 launch, approved copy due January 8. The release is blocked by the date conflict and the approval prerequisite.',68)
y=card(y,'After reviewed changes','Five pages, January 10 launch and unique-title acceptance wording. Date conflict cleared; approved copy remains outstanding.',68)
y=section(y-6,'Reproducible verification','Three journeys passed Chromium and WebKit at 360 and 1280 px. Changing five pages to seven asks for two more names. Undo restores the previous decision.')
finish()

y=heading('Engineering','Local, source-bound architecture',4)
y=para('HTML / CSS / JavaScript · static Vercel hosting · Node test runner · Python / Playwright · GitHub Actions. No model calls, training dataset, database, API key or external client-text processing.',48,y,499,11,15)-24
nodes=[('Immutable source + reply ledger','Original and separate reply message IDs; validated revision operations and exact UTF-16 offsets.'),('Effective source + bounded NLP','Local rules classify scoped requirements, constraints, exclusions, quantities, dates and permissions.'),('Conflict / dependency engine','Compatible explicit bounds, paired evidence and directed edges. Propagate holds, detect cycles, and respect reviewer Hold/Resume for scoped grants.'),('One report per revision','Lifecycle, separate project-level blockers, five per-deliverable checks, adaptive question ordering and consistent drafts.'),('Browser-controlled outputs','Editable drafts, text, copy, print, best-effort redaction/fingerprint and explicit editable JSON save.')]
for i,(title,body) in enumerate(nodes):
 rect(48,y-62,W-96,62,light if i%2==0 else paper,border)
 text(62,y-18,title,11,teal,'Helvetica-Bold');para(body,62,y-27,W-124,10.2,13)
 y-=72
 if i<len(nodes)-1:
  c.setStrokeColor(color(teal));c.line(W/2,y+10,W/2,y+1);c.line(W/2,y+1,W/2-4,y+5);c.line(W/2,y+1,W/2+4,y+5)
y=section(y-6,'Technical safeguards','A prerequisite mention alone does not authorize implementation. Preview validates version, exact evidence and draft bounds before acceptance; replay validates replacement ranges. Oversized generated drafts are rejected before altering the review. Untrusted text is rendered as text. CSP disallows connections. Client confirmation and review remain necessary.')
finish()

y=heading('Evidence','Tested behavior, measured trade-offs',5)
y=para('Runtime evidence is pinned to GitHub commit 23153452afb5714fffb52cab2dc0382a95da3faa. Packaging and public deployment qualification are recorded separately in the repository. These counts distinguish test kinds.',48,y,499,10.5,14)-16
for title,data in [('1,506 / 1,506','Node checks include the 1,342 baseline entries. All 30 private audit cases also passed on replay, including 11 former errors and four partial results.'),('10,000 / 10,000','Separate generated expansion executions (9,400 distinct inputs); not an accuracy estimate.'),('28 / 28 fixed predicates','Disclosed cases preserved all 266 exact references. The budget conflict now retains its decision ID across wording changes.')]:
 y=card(y,title,data,58)
y=h2(y-6,'Frozen synthetic ordering experiment')
y=para('12 authored scenario oracles in a fixture commit timestamped before ranking implementation. Equal budgets: 5 turns / 6 effort units per case. Same eligible pool, fixed vs adaptive order. First-five lists and full traces are in qa/round3-convergence-ordering-results.json.',48,y,499,10,13)-14
rows=[('Measure','Fixed','Adaptive'),('Decisions covered','47 / 53','48 / 53'),('Effort units','63','68'),('Turns','46','47'),('Unresolved','6','5')]
for i,row in enumerate(rows):
 c.setFillColor(color(teal if i==0 else (paper if i%2 else '#FFFFFF')));c.rect(48,y-24,W-96,24,fill=1,stroke=0)
 for x,v in zip([60,330,440],row):text(x,y-16,v,10,'#FFFFFF' if i==0 else ink,'Helvetica-Bold' if i==0 else 'Helvetica')
 y-=24
y-=11
y=para('Coverage wins/ties/losses: 1/11/0. Adaptive covered one more decision but incurred five extra estimated effort units and one additional turn. No human-feedback or efficiency claim. Each method encountered one unmapped answer.',48,y,499,10,13)-10
text(48,y,'CI: 52053491410 + 52053491419 | Reproduce from the README.',9,muted)
finish()

y=heading('Handoff','Limits, roadmap and ownership',6)
y=section(y,'Known product limits','English deterministic rules can miss implied intent, unfamiliar phrases, complex exceptions and ambiguous dates. Explicit clause replacement is required for revisions outside supported page counts. Unrecognized linked answers remain unresolved. Readiness is not legal authorization. Input: combined 8,000 UTF-16 units; 24 reply events. Dense reviews beyond safe generated-draft limits are rejected; redaction is best-effort. No independent user study, WCAG certification or penetration test is claimed.')
y=section(y,'30 days: validate with target users','Recruit freelancers for independent usability and blinded scope annotation. Measure false commitments, false holds, agreement and actual clarification effort. Improve the development set separately from frozen evaluation.')
y=section(y,'60 days: deepen language support','Handle richer multi-object scopes and temporal conditions. Add native-language-reviewed multilingual cases. Perform manual accessibility and security review.')
y=section(y,'90 days: accountable collaboration','Explore explicit opt-in encrypted persistence, multi-reviewer evidence and stronger audit trails. Keep browser-local use available without paid APIs.')
y=section(y,'Eligibility and baseline','Round 3: 26 Dec 2026 23:59 IST to 29 Dec 2026 23:59 IST. Work began after opening from baseline a7a5635b97667241a7d7b61729dac663275d42bd. The pre-opening experimental branch was preserved separately and is not part of this release.')
y=section(y,'Participant and contribution (for leader review)','Purushothaman R, Team Lion, VIT Vellore, Integrated M.Tech CSE (Data Science). Solo product owner and engineering lead: defined the product, clarified acceptance criteria and directed implementation and release review. ChatGPT/Codex provided substantial code, testing, deployment and documentation assistance. Leader must verify and express the certificate lines in his own words.')
finish();c.save()
print(P)
