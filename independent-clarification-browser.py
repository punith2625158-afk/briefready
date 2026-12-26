"""Independent Round 3 browser gate: actual Chromium keyboard, duplicate and reload.

Run from the candidate checkout:
  PYTHONDONTWRITEBYTECODE=1 python independent-clarification-browser.py
Optional BRIEFREADY_DIST=/absolute/path/to/dist and CHROMIUM_PATH=/path/to/chromium.
No project files are written. Every test input is synthetic. Browser contexts
are ephemeral; this is not a physical-phone or screen-reader test.
"""
import os
import re
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

DIST = Path(os.environ.get("BRIEFREADY_DIST", "dist")).resolve()
ORIGINAL = (
    "Build a three-page website. Launch date must be January 4, 2027. "
    "Launch requires approved page copy from Priya. "
    "Priya will deliver approved page copy January 8, 2027."
)
REPLY = (
    "Build a five-page website. Launch date must be January 10, 2027. "
    "Each page must have a unique title."
)
DUPLICATE = REPLY.upper()
CLINIC = (
    "Build a simple appointment page. Collect name and email. "
    "Send reminders, but never send email."
)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def tab_to(page, locator, *, limit=160):
    """Traverse actual Tab focus order; fail if the target cannot be reached."""
    expect(locator).to_be_visible()
    for _ in range(limit):
        if locator.evaluate("(element) => element === document.activeElement"):
            return
        page.keyboard.press("Tab")
    raise AssertionError(f"Control unreachable by keyboard in {limit} tabs: {locator}")

def activate(page, locator):
    tab_to(page, locator)
    expect(locator).to_be_enabled()
    page.keyboard.press("Enter")

def choose_section(page, name):
    """The radiogroup uses roving tabindex: Home then arrow keys, not Tab per radio."""
    current = page.locator('#tabs button[aria-checked="true"]')
    tab_to(page, current)
    page.keyboard.press("Home")
    for _ in range({"Findings": 0, "Brief": 1, "Checklist": 2, "Questions": 3}[name]):
        page.keyboard.press("ArrowRight")
    expect(page.get_by_role("radio", name=re.compile("^" + name + r"(?: \(edited draft\))?$"))).to_be_checked()

def set_checkbox(page, locator):
    tab_to(page, locator)
    assert not locator.is_checked()
    page.keyboard.press("Space")
    expect(locator).to_be_checked()

def assert_reflow(page, width):
    assert page.evaluate("document.documentElement.scrollWidth") <= width

def dirty(page):
    # Directly assert the real application event listener; this is separate
    # from the actual navigation/dialog proof immediately below.
    return not page.evaluate(
        "window.dispatchEvent(new Event('beforeunload', {cancelable: true}))"
    )

def cancelled_reload(page):
    # Schedule a real reload after JS evaluation has returned. Because this test
    # already interacted by keyboard, Chromium should permit beforeunload UI.
    seen = []
    def cancel(dialog):
        seen.append(dialog.type)
        dialog.dismiss()
    page.once("dialog", cancel)
    with page.expect_event("dialog", timeout=7000):
        page.evaluate("setTimeout(() => window.location.reload(), 0)")
    assert seen == ["beforeunload"], seen

def clean_reload(page, raw):
    unexpected = []
    def record(dialog):
        unexpected.append(dialog.type)
        dialog.dismiss()
    page.on("dialog", record)
    try:
        page.reload(wait_until="domcontentloaded", timeout=10000)
        expect(raw).to_have_value("")
    finally:
        page.remove_listener("dialog", record)
    assert not unexpected, unexpected

assert (DIST / "index.html").is_file(), f"Missing candidate dist: {DIST}"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(DIST)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH") or None,
            args=["--no-sandbox"],
        )
        try:
            for width in (320, 1280):
                context = browser.new_context(
                    viewport={"width": width, "height": 800},
                    permissions=["clipboard-read", "clipboard-write"],
                )
                try:
                    page = context.new_page()
                    errors, requests = [], []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    page.on("request", lambda req: requests.append((req.method, req.url)))
                    page.goto(url)
                    raw = page.get_by_role("textbox", name="Client request", exact=True)
                    run = page.get_by_role("button", name="Review request", exact=True)

                    # Empty and invalid input + accessible entry focus.
                    page.keyboard.press("Tab")
                    expect(page.locator(".skip-link")).to_be_focused()
                    page.keyboard.press("Enter")
                    expect(raw).to_be_focused()
                    activate(page, run)
                    expect(raw).to_be_focused()
                    expect(page.locator("#msg")).to_contain_text("Enter a project request")
                    raw.fill("x" * 8001)
                    activate(page, run)
                    expect(raw).to_be_focused()
                    expect(raw).to_have_attribute("aria-invalid", "true")

                    # Real keyboard review entry and workflow; no mouse activation.
                    raw.fill(ORIGINAL)
                    activate(page, run)
                    expect(raw).to_have_value(ORIGINAL)
                    expect(page.get_by_role("region", name="Implementation readiness")).to_contain_text("blocked")
                    assert_reflow(page, width)
                    activate(page, page.get_by_role("button", name="Record a client reply", exact=True))
                    panel = page.get_by_role("region", name="Resolve client questions")
                    reply = panel.get_by_role("textbox", name="Client reply")
                    expect(reply).to_be_focused()
                    page.keyboard.insert_text(REPLY)
                    changes = panel.get_by_text("Explicitly supersede earlier wording", exact=True)
                    activate(page, changes)
                    for text in ("Build a three-page website.", "Launch date must be January 4, 2027."):
                        set_checkbox(page, panel.get_by_role("checkbox", name=text, exact=True))
                    preview = panel.get_by_role("button", name="Preview reply", exact=True)
                    activate(page, preview)
                    heading = panel.get_by_role("heading", name="Not applied · Preview of changes")
                    expect(heading).to_be_focused()
                    expect(panel).to_contain_text("Prior scope issue no longer detected")
                    expect(panel).to_contain_text("New detected scope issue")
                    apply = panel.get_by_role("button", name="Apply reviewed reply", exact=True)
                    expect(apply).to_be_disabled()
                    assert_reflow(page, width)

                    # Cancel by keyboard restores focus without changing original.
                    activate(page, panel.get_by_role("button", name="Cancel preview", exact=True))
                    expect(heading).not_to_be_visible()
                    expect(preview).to_be_focused()
                    expect(raw).to_have_value(ORIGINAL)
                    expect(panel).not_to_contain_text("Decision 1")

                    # Explicit human confirmation is the only route to apply.
                    activate(page, preview)
                    verified = panel.get_by_role(
                        "checkbox", name="I verified these are the client's agreed words and changes."
                    )
                    set_checkbox(page, verified)
                    expect(apply).to_be_enabled()
                    activate(page, apply)
                    expect(panel).to_contain_text("Decision 1")
                    expect(panel.get_by_text("Resolve client questions · 1 reviewed", exact=True)).to_be_focused()
                    expect(raw).to_have_value(ORIGINAL)
                    expect(page.get_by_role("region", name="Implementation readiness")).to_contain_text("readiness checks met")
                    expect(page.get_by_role("region", name="Implementation readiness")).to_contain_text("blocked")
                    assert_reflow(page, width)

                    # Pick exact reviewed-reply evidence. Original source remains immutable.
                    selected_fact = page.locator("#facts button.fact").filter(
                        has_text="Each page must have a unique title"
                    )
                    expect(selected_fact).to_have_count(1)
                    activate(page, selected_fact)
                    expect(page.locator("#evidence-quote")).to_have_text("Each page must have a unique title")
                    expect(page.locator("#evidence-location")).to_contain_text("Reviewed reply 1")
                    expect(raw).to_have_value(ORIGINAL)
                    activate(page, page.get_by_role("button", name="Back to review"))

                    # Try reapplying the same reply with changed letter case.
                    tab_to(page, reply)
                    page.keyboard.insert_text(DUPLICATE)
                    activate(page, preview)
                    expect(panel).to_contain_text("already been applied")
                    expect(panel).not_to_contain_text("Decision 2")
                    expect(heading).not_to_be_visible()
                    assert dirty(page), "Pending duplicate reply was not represented in dirty snapshot"

                    # Real beforeunload dialog must allow staying in the current review.
                    cancelled_reload(page)
                    expect(raw).to_have_value(ORIGINAL)
                    expect(reply).to_have_value(DUPLICATE)
                    expect(panel).to_contain_text("Decision 1")
                    expect(panel).not_to_contain_text("Decision 2")

                    # Removing pending draft leaves only the approved decision to export.
                    tab_to(page, reply)
                    page.keyboard.press("Control+a")
                    page.keyboard.press("Backspace")
                    expect(reply).to_have_value("")
                    assert dirty(page), "Recorded decision is unsaved until complete export"
                    choose_section(page, "Brief")
                    brief = page.locator("#out")
                    assert "five pages" in brief.input_value().lower() or "five-page" in brief.input_value().lower()
                    assert "January 10, 2027" in brief.input_value()
                    assert "January 4, 2027" not in brief.input_value()
                    activate(page, page.get_by_role("button", name="Copy all", exact=True))
                    expect(page.locator("#status")).to_contain_text("Copied")
                    copied = page.evaluate("navigator.clipboard.readText()")
                    assert ORIGINAL in copied and REPLY in copied
                    assert DUPLICATE not in copied
                    assert "Explicitly superseded clauses" in copied
                    assert copied.count("Decision 1 —") == 1
                    assert "Decision 2 —" not in copied
                    assert not dirty(page), "Complete copy did not clear the exact exported snapshot"

                    # Actual clean reload: no prompt, no unintended data persistence.
                    clean_reload(page, raw)
                    expect(page.locator("#result")).to_be_hidden()
                    assert page.evaluate("localStorage.length + sessionStorage.length") == 0

                    # Original Round 2 main journeys still work.
                    raw.fill(CLINIC)
                    activate(page, run)
                    expect(raw).to_have_value(CLINIC)
                    expect(page.locator("#facts")).to_contain_text("Outbound email · Excluded")
                    # The same source-linked finding may appear twice in summaries;
                    # target only actual findings rather than summary navigation.
                    fact = page.locator("#facts button.fact").filter(has_text="Outbound email · Excluded")
                    expect(fact).to_have_count(1)
                    activate(page, fact)
                    expect(page.locator("#evidence-quote")).to_have_text("never send email")
                    assert raw.evaluate("(e) => e.value.slice(e.selectionStart,e.selectionEnd)") == "never send email"
                    activate(page, page.get_by_role("button", name="Back to review"))
                    choose_section(page, "Checklist")
                    checklist = page.locator("#out")
                    assert "[ ] Outbound email" not in checklist.input_value()
                    checklist.fill(checklist.input_value() + "\n[ ] QA manual note")
                    activate(page, page.get_by_role("button", name="Copy all", exact=True))
                    expect(page.locator("#status")).to_contain_text("Copied")
                    copied = page.evaluate("navigator.clipboard.readText()")
                    assert CLINIC in copied and "To be confirmed · [ ] QA manual note" in copied
                    choose_section(page, "Questions")
                    first = next(line.strip() for line in page.locator("#out").input_value().splitlines() if line.strip())
                    assert re.match(r"^1\.\s+", first) and re.search(r"\bchannel\b[^?]*\b(?:allowed|permitted)\b", first, re.I), first
                    assert_reflow(page, width)
                    assert all(method == "GET" and request.startswith(url + "/") for method, request in requests), requests
                    assert not errors, errors
                    print(f"PASS independent Chromium keyboard/reload/duplicate workflow {width}px")
                finally:
                    context.close()
        finally:
            browser.close()
finally:
    server.shutdown()
    server.server_close()

