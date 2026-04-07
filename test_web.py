import sys
from fastapi.testclient import TestClient
from main import app
from app.core.auth import UserRecord

class DummyUser(UserRecord):
    username = 'maksim'
    password_hash = '123'
    role = 'admin'

def dummy_get_current_user(request):
    return DummyUser()

import app.api.pages.numbers as numbers_module
numbers_module.get_current_user = dummy_get_current_user

client = TestClient(app)
print("tasks for kr:", client.get("/numbers/5/kr").text.count("task_card_"))
print("tasks for kr2:", client.get("/numbers/5/kr2").text.count("task_card_"))
