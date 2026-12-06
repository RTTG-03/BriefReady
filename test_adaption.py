
from dotenv import load_dotenv
from adaption import Adaption

load_dotenv()

client = Adaption()

response = client.responses.create(
    model="qwen3.5-397b",
    input="Reply with exactly: BriefReady connected successfully!"
)

print(response.output_text)
