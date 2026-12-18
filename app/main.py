
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from app.db.base import Base
from app.db.task_session import engine
from app.models.task_model import Task
from app.api.v1.routers.task_routes import router as task_router
from app.api.v1.routers.task_ui import router as task_ui_router
from app.api.v1.routers.note_ui import router as notes_ui_router


BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="Task Management API")


# Initialize templates
app.state.templates = Jinja2Templates(
    directory=str(BASE_DIR / "templates")
)


# Static files
app.mount(
    "/static",
    StaticFiles(directory=str(BASE_DIR / "static")),
    name="static"
)

# Create database tables (development only)
Base.metadata.create_all(bind=engine)


# Register API routes
app.include_router(
    task_router,
    prefix="/api/v1"
)
# Browser UI routes
app.include_router(task_ui_router)
app.include_router(notes_ui_router)

@app.get("/")
def home(request: Request):

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="home.html",
        context={
            "title": "Task Management",
            "message": "Welcome to FastAPI with SQLAlchemy!"
        }
    )

