"""Optional UI regression: run npm start, then python test/browser/progress.py.
Requires playwright (Python) and Chromium; set CHROMIUM_PATH to a system binary.
An isolated browser context and two synthetic courses keep real study data untouched.
"""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

URL = os.environ.get("RECALL_URL", "http://127.0.0.1:4173/")
KEY = "recall-lab:progress:v1"
CARDS = [("where", "sql", "WHERE?"), ("having", "sql", "HAVING?"), ("median", "stats", "Median?")]
DECK = {"cards": [{"id": i, "course": c, "question": q, "answer": i} for i, c, q in CARDS],
        "courses": [{"id": c, "title": c} for c in ("sql", "stats")], "problems": []}


def page(context, course="sql"):
    p = context.new_page()
    p.goto(URL)
    p.locator("#course").select_option(course)
    p.locator("#reveal").wait_for()
    return p


def question(p):
    return p.locator("#card-question").inner_text()


def ready(p):
    p.locator("#reveal").click()


def grade(p, value):
    p.locator(f'button[data-grade="{value}"]').click()
    p.locator("#grades").wait_for(state="hidden")


def study(p, value):
    ready(p)
    grade(p, value)


def settings(p):
    if p.locator("details.settings").get_attribute("open") is None:
        p.locator("details.settings summary").click()


def saved(p):
    return p.evaluate("(k) => JSON.parse(localStorage.getItem(k))", KEY)


def log(p):
    return [(e["id"], e["grade"]) for e in saved(p)["log"]]


def clear(p):
    settings(p)
    p.once("dialog", lambda d: d.accept())
    p.locator("#clear").click()
    p.wait_for_function("document.querySelector('#notice').textContent.includes('Cleared progress')")


def download(p):
    settings(p)
    with p.expect_download() as event:
        p.locator("#export").click()
    with TemporaryDirectory() as tmp:
        dest = Path(tmp) / "progress.json"
        event.value.save_as(dest)
        return json.loads(dest.read_text())


def context(browser):
    ctx = browser.new_context()
    ctx.route("**/deck.json", lambda r: r.fulfill(json=DECK))
    return ctx


def main(browser):
    ctx = context(browser)
    a, b = page(ctx), page(ctx)
    assert question(a) == question(b) == "WHERE?"
    ready(b)
    study(a, "good")
    assert question(a) == "HAVING?"
    study(a, "easy")
    assert log(a) == [("where", "good"), ("having", "easy")]
    grade(b, "hard")
    b.reload()
    b.get_by_text("Done for today", exact=True).wait_for()
    assert b.locator("#ledger tr").first.locator("td").nth(1).inner_text() == "2"
    print("stale same-card grade, after reload:", log(b), flush=True)
    assert log(b) == [("where", "good"), ("having", "easy")]
    assert saved(b)["cards"]["where"]["reps"] == 1
    ctx.close()

    ctx = context(browser)
    a, b = page(ctx), page(ctx, "stats")
    ready(a)
    ready(b)
    # Force both writers to queue on the actual browser lock before releasing either.
    a.evaluate("""key => new Promise(held => {
      navigator.locks.request(key, () => new Promise(release => {
        window.releaseTestLock = release; held();
      }));
    })""", KEY)
    a.locator('button[data-grade=good]').dispatch_event("click")
    b.locator('button[data-grade=hard]').dispatch_event("click")
    a.wait_for_function("async k => (await navigator.locks.query()).pending.filter(l => l.name === k).length === 2",
                        arg=KEY)
    a.evaluate("window.releaseTestLock()")
    a.locator("#grades").wait_for(state="hidden")
    b.locator("#grades").wait_for(state="hidden")
    a.reload()
    assert sorted(log(a)) == [("median", "hard"), ("where", "good")]
    assert saved(a)["introduced"]["count"] == 2
    print("different tabs, different cards:", log(a))
    ctx.close()

    ctx = context(browser)
    a = page(ctx)
    study(a, "good")
    b = page(ctx)
    assert question(b) == "HAVING?"
    ready(b)
    # A third tab clears; the stale tab may grade HAVING but must never restore WHERE.
    c = page(ctx)
    clear(c)
    grade(b, "easy")
    c.reload()
    print("clear then stale grade, after reload:", log(c), flush=True)
    assert log(c) == [("having", "easy")]
    assert list(saved(c)["cards"]) == ["having"]
    assert saved(c)["introduced"]["count"] == 1
    assert download(a) == saved(c)  # export from an idle tab
    ctx.close()

    # Stale importers confirm against the current history. Restore replaces it;
    # the next stale writer must build on the imported snapshot.
    ctx = context(browser)
    a, b = page(ctx), page(ctx, "stats")
    study(a, "good")
    backup = download(a)
    study(a, "easy")
    settings(b)
    prompts = []

    def load_backup(accept):
        def respond(dialog):
            prompts.append(dialog.message)
            dialog.accept() if accept else dialog.dismiss()
        b.once("dialog", respond)
        b.locator("#import").set_input_files(
            {"name": "study.json", "mimeType": "application/json", "buffer": json.dumps(backup).encode()})
        b.wait_for_function("document.querySelector('#import').value === ''")

    load_backup(False)
    assert "Replace progress for 2 cards" in prompts[-1]
    assert len(log(b)) == 2
    load_backup(True)
    assert saved(b) == backup
    b.locator("#import").set_input_files(
        {"name": "bad.json", "mimeType": "application/json", "buffer": b"not json"})
    b.wait_for_function("document.querySelector('#notice').textContent.includes('not a JSON file')")
    assert saved(b) == backup
    a.locator("#course").select_option("stats")
    study(a, "hard")
    a.reload()
    assert log(a) == [("where", "good"), ("median", "hard")]
    print("backup cancel, replace, invalid file, then stale grade: passed")
    ctx.close()

    ctx = context(browser)
    a, b = page(ctx), page(ctx, "stats")
    study(a, "again")
    study(b, "good")
    # The remote update must not lose the Again card in this session.
    study(a, "easy")
    assert question(a) == "WHERE?"
    study(a, "good")
    assert log(a) == [("where", "again"), ("median", "good"), ("having", "easy"), ("where", "good")]
    assert saved(a)["introduced"]["count"] == 3
    print("same-tab Again and regrade across a remote write: passed")
    ctx.close()

    for method in ["getItem", "setItem"]:
        ctx = context(browser)
        ctx.add_init_script(f"Storage.prototype.{method} = () => {{ throw new DOMException('blocked', 'SecurityError'); }}")
        a = page(ctx)
        study(a, "good")
        study(a, "easy")
        assert "not saving progress" in a.locator("#notice").inner_text()
        assert [x["id"] for x in download(a)["log"]] == ["where", "having"]
        clear(a)
        assert "not saving progress" in a.locator("#notice").inner_text()
        assert download(a)["log"] == []
        ctx.close()
    print("denied storage reads/writes: session, download and clear passed")

    ctx = context(browser)
    ctx.add_init_script("Object.defineProperty(navigator, 'locks', {value: undefined})")
    a = page(ctx)
    assert "one tab" in a.locator("#notice").inner_text()
    study(a, "good")
    a.reload()
    assert log(a) == [("where", "good")]
    print("no Web Locks: single-tab save and reload passed")
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            main(browser)
        finally:
            browser.close()
