from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote_plus, urlparse
from playwright.sync_api import sync_playwright
import json
import threading
import queue

tasks = queue.Queue()

def browser_loop():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        page = browser.new_page()

        print("🌐 Persistent browser started!", flush=True)

        while True:
            task, result_queue = tasks.get()

            try:
                action = task.get("action")
                value = task.get("value", "")

                if action == "google_search":
                    url = (
                        "https://www.google.com/search?q="
                        + quote_plus(value)
                    )

                elif action == "youtube_search":
                    url = (
                        "https://www.youtube.com/results?search_query="
                        + quote_plus(value)
                    )

                elif action == "open_website":
                    parsed = urlparse(value)

                    if parsed.scheme != "https" or not parsed.hostname:
                        raise ValueError("Invalid HTTPS URL")

                    url = value

                elif action == "summarize_website":
                    if page.url in ("about:blank", ""):
                        raise ValueError("Open a website before summarizing")

                    result_queue.put({
                        "success": True,
                        "title": page.title(),
                        "url": page.url,
                        "content": page.locator("body").inner_text(
                            timeout=15000
                        )[:12000]
                    })
                    continue

                else:
                    raise ValueError("Unsupported action")

                page.goto(
                    url,
                    wait_until="domcontentloaded",
                    timeout=30000
                )

                result_queue.put({
                    "success": True,
                    "title": page.title(),
                    "url": page.url
                })

            except Exception as error:
                result_queue.put({
                    "success": False,
                    "error": str(error)
                })


class Handler(BaseHTTPRequestHandler):

    def do_POST(self):
        if self.path != "/execute":
            self.send_error(404)
            return

        length = int(self.headers.get("Content-Length", 0))

        if length <= 0 or length > 10000:
            self.send_error(400)
            return

        try:
            task = json.loads(
                self.rfile.read(length).decode("utf-8")
            )

            result_queue = queue.Queue()
            tasks.put((task, result_queue))

            result = result_queue.get(timeout=60)

            body = json.dumps(result).encode("utf-8")

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        except Exception as error:
            self.send_error(500, str(error))


if __name__ == "__main__":
    thread = threading.Thread(
        target=browser_loop,
        daemon=True
    )
    thread.start()

    server = ThreadingHTTPServer(
        ("127.0.0.1", 8765),
        Handler
    )

    print("🤖 Browser controller running on localhost:8765")
    server.serve_forever()
