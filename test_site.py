from fastapi.testclient import TestClient
from main import app

client = TestClient(app)
try:
    response = client.get("/")
    print("Status:", response.status_code)
    if response.status_code != 200:
        print("Body:", response.text[:200])
except Exception as e:
    print("Exception on get /:", repr(e))

