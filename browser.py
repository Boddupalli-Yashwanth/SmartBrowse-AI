from playwright.sync_api import sync_playwright

def open_website(url):
    with sync_playwright() as p:

        browser = p.chromium.launch(headless=False)

        page = browser.new_page()

        page.goto(url)

        print("✅ Website opened successfully!")
        print("🌐 Website Title:", page.title())

        print("\n🤖 SmartBrowse AI Browser is Running!")

        input("\nPress ENTER in Terminal to close the browser...")

        browser.close()

open_website("https://www.google.com")
