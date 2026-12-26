"""Run from the repository root after installing Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def exercise(page):
    issues = []
    page.on("pageerror", lambda exc: issues.append(str(exc)))
    page.on("request", lambda req: issues.append(req.url) if not req.url.startswith("file:") else None)
    page.set_default_timeout(3500)
    url = Path("dist/index.html").resolve().as_uri()

    def start(example):
        page.goto(url)
        page.reload()
        page.select_option("#examples", label=example)
        page.click("#run")
        expect(page.locator("#facts")).to_be_visible()

    def fit():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    def tab(n):
        page.locator("#tabs button").nth(n).click()

    start("Role permissions")
    page.get_by_text("Permissions by role", exact=False).first.click()
    page.get_by_text("Delivery order and acceptance checks", exact=False).first.click()
    expect(page.locator("#facts")).to_contain_text("intern · Deny")
    expect(page.locator("#facts")).to_contain_text("the system shall deny the action")
    fit()
    page.get_by_role("button", name="Show source: “Interns must never export CSV files”").last.click()
    assert page.locator("#raw").evaluate("el=>el.value.slice(el.selectionStart,el.selectionEnd)") == "Interns must never export CSV files"
    tab(2)
    assert "Enforce permission" in page.input_value("#out")

    start("Optional prerequisite")
    tab(2)
    assert "[ ] Implement login" not in page.input_value("#out")
    tab(3)
    expect(page.locator("#answers option").first).to_contain_text("Login")
    page.fill("#answers input", "The client approved sign-in")
    page.get_by_role("button", name="Include", exact=True).click()
    tab(2)
    output = page.input_value("#out")
    assert output.index("[ ] Implement login") < output.index("[ ] Support Export")
    assert "Delivery sequence" in output

    start("Store and guest checkout")
    original = page.input_value("#raw")
    page.get_by_text("Simulate a scope change", exact=True).click()
    page.get_by_label("Comparison mode").select_option(index=1)
    box = page.get_by_label("Hypothetical client request")
    box.fill("Remove login and allow guest checkout.")
    page.get_by_role("button", name="Compare scope").click()
    expect(page.locator("#facts")).to_contain_text("prove ownership")
    expect(page.locator("#facts")).to_contain_text("payment receipt")
    expect(page.locator("#raw")).to_have_value(original)
    fit()
    box.fill("Remove login if approved.")
    page.get_by_role("button", name="Compare scope").click()
    expect(page.locator("#facts")).to_contain_text("one recognized feature")
    tab(2)
    assert "[ ] Implement login" in page.input_value("#out")
    assert "[ ] Support guest checkout" not in page.input_value("#out")

    for source, button in [
        ("Build a dashboard. Managers can export CSV. Managers cannot export CSV.", "Allow"),
        ("Build a dashboard. Export depends on login.", "Available"),
    ]:
        page.reload()
        page.fill("#raw", source)
        page.click("#run")
        tab(3)
        page.fill("#answers input", "Confirmed for this release")
        page.get_by_role("button", name=button, exact=True).click()
        fit()
        tab(2)
        result = page.input_value("#out")
        assert ("Superseded by client decision" if button=="Allow" else "[ ] Support Export") in result
        assert "[ ] Implement login" not in result
        tab(3)
        page.get_by_role("button", name="Undo last entry").click()
        tab(2)
        assert "Confirmed for this release" not in page.input_value("#out")
    assert not issues, issues

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for width in [360, 1280]:
            page = browser.new_page(viewport={"width":width,"height":800})
            exercise(page)
            page.close()
            print("Semantic browser workflows passed at", width)
        browser.close()
