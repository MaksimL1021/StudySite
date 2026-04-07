import asyncio
from fastapi.testclient import TestClient
from main import app
from app.core.auth import create_access_token
from app.application.users.services import UserService
from app.infrastructure.db.repositories.users_repo import DbUserRepository
from app.infrastructure.db.session import get_session_factory

client = TestClient(app)
token = "fake-token"
response = client.get("/numbers/1/kr", cookies={"access_token": token})
print(response.status_code)
if "task-card" in response.text:
    print("Found task-card in response. Count:", response.text.count("task-card"))
else:
    print("No task-cards found.")
