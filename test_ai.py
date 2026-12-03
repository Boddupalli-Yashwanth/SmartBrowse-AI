from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI()

print("🤖 SmartBrowse AI Connection Test")

try:
    response = client.responses.create(
        model="gpt-4.1-mini",
        input="Say: SmartBrowse AI connected successfully!"
    )

    print("✅ AI Response:")
    print(response.output_text)

except Exception as e:
    print("❌ Connection Error:")
    print(e)
