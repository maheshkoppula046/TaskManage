
from fastapi import APIRouter, Request, Depends, Form
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.db.task_session import get_db
from app.schemas.task_schema import TaskCreate, TaskUpdate
from app.services import task_service

router = APIRouter(tags=["Task UI"])


# 1. Display all tasks
@router.get("/")
@router.get("/tasks")
def task_dashboard(
    request: Request,
    status : str = "all",
    db: Session = Depends(get_db)
):
    all_tasks = task_service.get_tasks(db)

    if status == "completed":
        tasks = [task for task in all_tasks if task.completed is True]
    elif status == "pending":
        tasks = [task for task in all_tasks if task.completed is False]
    else:
        status = 'all'
        tasks = all_tasks

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks/list.html",
        context={"tasks": tasks,
                "all_tasks": all_tasks,
                "selected_status": status
                }
    )


# 2. Display create form
@router.get("/tasks/create")
def create_task_page(request: Request):

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks/create.html",
        context={}
    )


# 3. Create task
@router.post("/tasks/create")
def create_task_ui(
    title: str = Form(...),
    email: str = Form(...),
    description: str = Form(""),
    work_note: str = Form(""),
    completed: bool = Form(False),
    db: Session = Depends(get_db)
):
    task_data = TaskCreate(
        title=title,
        email=email,
        description=description or None,
        work_note=work_note or None,
        completed=completed
    )

    task_service.create_new_task(db, task_data)

    return RedirectResponse(
        url="/tasks",
        status_code=303
    )


# 4. Display individual task
@router.get("/tasks/{task_id}")
def task_detail_page(
    request: Request,
    task_id: str,
    db: Session = Depends(get_db)
):
    task = task_service.get_task(db, task_id)

    if not task:
        return RedirectResponse("/tasks", status_code=303)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks/detail.html",
        context={"task": task}
    )


# 5. Display edit form
@router.get("/tasks/{task_id}/edit")
def edit_task_page(
    request: Request,
    task_id: str,
    db: Session = Depends(get_db)
):
    task = task_service.get_task(db, task_id)


    if not task:
        return RedirectResponse("/tasks", status_code=303)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks/edit.html",
        context={"task": task}
    )


# 6. Update task
@router.post("/tasks/{task_id}/update")
def update_task_ui(
    task_id: str,
    title: str = Form(...),
    email: str = Form(...),
    description: str = Form(""),
    work_note: str = Form(""),
    completed: bool = Form(False),
    db: Session = Depends(get_db)
):
    task_data = TaskUpdate(
        title=title,
        email=email,
        description=description or None,
        work_note=work_note or None,
        completed=completed
    )

    task_service.update_existing_task(
        db, task_id, task_data
    )

    return RedirectResponse("/tasks", status_code=303)


# 7. Display delete confirmation
@router.get("/tasks/{task_id}/delete")
def delete_task_page(
    request: Request,
    task_id: str,
    db: Session = Depends(get_db)
):
    task = task_service.get_task(db, task_id)

    if not task:
        return RedirectResponse("/tasks", status_code=303)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks/delete.html",
        context={"task": task}
    )


# 8. Delete task
@router.post("/tasks/{task_id}/delete")
def delete_task_ui(
    task_id: str,
    db: Session = Depends(get_db)
):
    task_service.remove_task(db, task_id)

    return RedirectResponse("/tasks", status_code=303)
