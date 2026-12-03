from playwright.sync_api import sync_playwright

print("🤖 Welcome to SmartBrowse AI!")

command = input("Enter your instruction: ")

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False)
    page = browser.new_page()

    if "search" in command.lower():
        query = command.lower().replace("search google for", "").replace("search", "").strip()

        page.goto("https://www.google.com/search?q=" + query.replace(" ", "+"))

        print("✅ Search completed!")
        print("🌐 Website:", page.title())
    else:
        print("❌ Command not recognized.")

    input("\nPress ENTER to close the browser...")
    browser.close()
