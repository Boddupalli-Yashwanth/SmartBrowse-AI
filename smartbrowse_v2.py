import json
import requests
from urllib.parse import quote_plus, urlparse
from playwright.sync_api import sync_playwright

MODEL = "qwen2.5:3b"

print("\n🤖 SMARTBROWSE AI — VERSION 2")
print("AI-Powered Website Interaction")
print("--------------------------------")

def understand_command(command):
    response = requests.post(
        "http://localhost:11434/api/chat",
        json={
            "model": MODEL,
            "messages": [
                {
                    "role": "system",
                    "content": """
You are SmartBrowse AI.

Convert browser instructions into JSON.

Supported actions:

1. google_search
2. youtube_search
3. open_website
4. unsupported

Return ONLY JSON with these keys:
"action": action name
"value": search query or HTTPS URL

Examples:

User: Search Google for Python courses
Output: {"action":"google_search","value":"Python courses"}

User: Open YouTube and search for Python tutorials
Output: {"action":"youtube_search","value":"Python tutorials"}

User: Open Wikipedia
Output: {"action":"open_website","value":"https://www.wikipedia.org"}

User: Delete my files
Output: {"action":"unsupported","value":""}

Do not include explanations.
"""
                },
                {
                    "role": "user",
                    "content": command
                }
            ],
            "format": "json",
            "stream": False
        },
        timeout=120
    )

    response.raise_for_status()
    return json.loads(response.json()["message"]["content"])


def execute_task(task):
    action = task.get("action")
    value = task.get("value", "")

    if action not in (
        "google_search",
        "youtube_search",
        "open_website"
    ):
        print("❌ Unsupported command.")
        return

    if not isinstance(value, str) or not value.strip():
        print("❌ Invalid command value.")
        return

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=False)
        page = browser.new_page()

        try:
            if action == "google_search":
                print("🔎 Searching Google...")
                page.goto(
                    "https://www.google.com/search?q="
                    + quote_plus(value)
                )

            elif action == "youtube_search":
                print("▶️ Opening YouTube...")
                page.goto("https://www.youtube.com")

                print("⌨️ Finding YouTube search box...")

                search_box = page.locator(
                    "input[name='search_query']"
                )

                search_box.wait_for(
                    state="visible",
                    timeout=15000
                )

                print("⌨️ Typing:", value)

                search_box.fill(value)
                search_box.press("Enter")

                page.wait_for_url(
                    "**/results?search_query=*",
                    timeout=15000
                )

                print("✅ YouTube search completed!")

            elif action == "open_website":
                parsed = urlparse(value)

                if (
                    parsed.scheme != "https"
                    or not parsed.hostname
                    or parsed.username
                    or parsed.password
                ):
                    raise ValueError(
                        "Only valid HTTPS URLs are supported."
                    )

                print("🌐 Opening:", value)
                page.goto(value)

            print("\n✅ Task completed!")
            print("📄 Page title:", page.title())

            input("\nPress ENTER to close browser...")

        finally:
            browser.close()


while True:
    command = input(
        "\n💬 Enter your instruction (or 'exit'): "
    ).strip()

    if command.lower() == "exit":
        print("👋 Goodbye!")
        break

    if not command:
        continue

    try:
        print("\n🧠 AI is understanding your instruction...")

        task = understand_command(command)

        print("🤖 AI Action:", task.get("action"))
        print("📌 Value:", task.get("value"))

        execute_task(task)

    except Exception as error:
        print("❌ Error:", error)
