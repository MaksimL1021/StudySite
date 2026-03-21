from fastapi.templating import Jinja2Templates
from starlette.requests import Request
from starlette.datastructures import URL
import asyncio

templates = Jinja2Templates(directory="app/templates")

async def test():
    class DummyUser:
        role = "admin"
        username = "admin"
    
    class DummyRequest:
        url = URL("http://localhost:8000/numbers/1/dz")
        state = {}
        def keys(self): return []
    
    req = DummyRequest()
    
    rendered = templates.get_template("dz/Шаблон1.html").render({
        "request": req,
        "user": DummyUser(),
        "number": "1",
        "label": "ДЗ",
        "tasks": [],
        "content_type": "dz"
    })
    
    if "global-edit-btn" in rendered:
        print("BUTTON IS PRESENT IN RENDERED HTML")
    else:
        print("BUTTON IS MISSING!")

asyncio.run(test())
