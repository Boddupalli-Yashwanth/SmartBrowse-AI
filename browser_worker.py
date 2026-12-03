import json
import sys
from urllib.parse import quote_plus, urlparse
from playwright.sync_api import sync_playwright

task = json.loads(sys.argv[1])

action = task["action"]
value = task["value"]

if action == "google_search":
    url = "https://www.google.com/search?q=" + quote_plus(value)

elif action == "youtube_search":
    url = "https://www.youtube.com/results?search_query=" + quote_plus(value)

elif action == "open_website":
    parsed = urlparse(value)

    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("Invalid HTTPS URL")

    url = value

else:
    raise ValueError("Unsupported browser action")

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False)

    page = browser.new_page()
    page.goto(url, wait_until="domcontentloaded")

    print("Browser opened:", page.title(), flush=True)
    print("Browser will stay open until you close it.", flush=True)

    try:
        page.wait_for_event("close", timeout=0)
    except Exception:
        pass

    browser.close()
