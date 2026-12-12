#!/usr/bin/env python3
"""Export /pitch to pitch-v2/orbit-deck.pdf using headless Google Chrome."""

import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000"
OUT_PDF = Path("pitch-v2/orbit-deck.pdf")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def main():
    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--headless=new"],
        )
        ctx = browser.new_context(viewport={"width": 1600, "height": 900}, device_scale_factor=2)
        page = ctx.new_page()
        page.goto(f"{BASE}/pitch", wait_until="networkidle")
        page.evaluate("() => document.fonts.ready")
        time.sleep(0.6)
        page.pdf(
            path=str(OUT_PDF),
            width="16in",
            height="9in",
            print_background=True,
            prefer_css_page_size=True,
            margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
        )
        browser.close()
    print(f"Exported {OUT_PDF} ({OUT_PDF.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
