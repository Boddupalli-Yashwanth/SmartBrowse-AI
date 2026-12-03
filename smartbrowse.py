import json
import requests
from urllib.parse import quote_plus, urlparse
from playwright.sync_api import sync_playwright

MODEL = "qwen2.5:3b"

print("\n🤖 SMARTBROWSE AI")
print("Your Free AI Browser Assistant")
print("--------------------------------")

command = input("\n💬 Enter your instruction: ")

print("\n🧠 AI is understanding your command...")

try:
    response = requests.post(
        "http://localhost:11434/api/chat",
        json={
            "model": MODEL,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You interpret browser instructions. "
                        "Return ONLY a JSON object with two keys: "
                        "'action' and 'value'. "
                        "Supported actions: search, open, unsupported. "
                        "For search, value is the search query. "
                        "For open, value is a complete HTTPS URL. "
                        "For unsupported, value is an empty string. "
                        "Do not include markdown or explanations."
                    )
                },
                {
                    "role": "user",
                    "content": command
                }
            ],
            "stream": False,
            "format": "json"
        },
        timeout=120
    )

    response.raise_for_status()

    ai_output = response.json()["message"]["content"]
    task = json.loads(ai_output)

    action = task.get("action")
    value = task.get("value", "")

    print("\n✅ AI understood your command!")
    print("Action:", action)
    print("Value:", value)

    if action not in ("search", "open") or not isinstance(value, str) or not value:
        print("❌ This command is not supported yet.")

    else:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=False)
            page = browser.new_page()

            if action == "search":
                url = "https://www.google.com/search?q=" + quote_plus(value)

            else:
                parsed = urlparse(value)

                if parsed.scheme != "https" or not parsed.hostname:
                    raise ValueError("Only valid HTTPS websites are allowed.")

                if parsed.username or parsed.password:
                    raise ValueError("URLs containing credentials are not allowed.")

                url = value

            print("\n🌐 Opening browser...")

            page.goto(url, wait_until="domcontentloaded", timeout=30000)

            print("✅ Browser action completed!")
            print("📄 Page title:", page.title())

            input("\nPress ENTER to close the browser...")
            browser.close()

except requests.exceptions.RequestException as error:
    print("\n❌ Ollama connection error:", error)
    print("Make sure Ollama is running.")

except Exception as error:
    print("\n❌ Error:", error)
