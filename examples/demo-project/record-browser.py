#!/usr/bin/env python3
"""Record REAL browser interactions with Chromium (Playwright video), no screenshots involved.
Usage: python3 record-browser.py 1|3|all
  1 = before.html (leaky copy, working demo)   3 = index.html (after the skill)"""
import pathlib, shutil, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
OUT = HERE / "rec-parts"
OUT.mkdir(exist_ok=True)
WHICH = sys.argv[1] if len(sys.argv) > 1 else "all"

def newest_webm(before):
    files = [p for p in OUT.glob("*.webm") if p not in before]
    return max(files, key=lambda p: p.stat().st_mtime)

def record(browser, html, actions, dest_name):
    seen = set(OUT.glob("*.webm"))
    ctx = browser.new_context(viewport={"width": 1280, "height": 800},
                              record_video_dir=str(OUT), record_video_size={"width": 1280, "height": 800})
    page = ctx.new_page()
    page.goto((HERE / html).as_uri())
    page.wait_for_timeout(2200)
    for act, arg in actions:
        if act == "click":
            page.get_by_role("button", name=arg).click()
        elif act == "fill":
            page.get_by_role("textbox", name="New plant name").fill(arg)
        page.wait_for_timeout(1700)
    page.wait_for_timeout(1800)
    ctx.close()
    shutil.move(str(newest_webm(seen)), str(OUT / dest_name))
    print(f"{dest_name} recorded")

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    if WHICH in ("all", "1"):
        record(browser, "before.html",
               [("click", "Water Basil"), ("click", "Snooze reminders")],
               "part1-before.webm")
    if WHICH in ("all", "3"):
        record(browser, "index.html",
               [("click", "Water Fiddle-leaf fig"), ("click", "Snooze reminders"),
                ("fill", "Prayer plant"), ("click", "Add plant")],
               "part3-after.webm")
    browser.close()
print("done:", sorted(p.name for p in OUT.glob("*.webm")))
