
from fastapi import APIRouter, Request, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.task_session import get_db
from app.schemas.task_schema import TaskCreate, TaskUpdate
from app.services import task_service

router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)


# GET ALL TASKS
@router.get("/")
def get_tasks(
    request: Request,
    db: Session = Depends(get_db)
):

    tasks = task_service.get_tasks(db)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="tasks.html",
        context={"tasks": tasks}
    )


# GET TASK BY ID
@router.get("/{task_id}")
def get_task(
    request: Request,
    task_id: str,
    db: Session = Depends(get_db)
):

    task = task_service.get_task(db, task_id)

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="task.html",
        context={"task": task}
    )


# CREATE TASK
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_task(
    request: Request,
    task: TaskCreate,
    db: Session = Depends(get_db)
):

    new_task = task_service.create_new_task(db, task)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="new_task.html",
        context={"task": new_task},
        status_code=status.HTTP_201_CREATED
    )


# UPDATE TASK
@router.put("/{task_id}")
def put_task(
    request: Request,
    task_id: str,
    task: TaskUpdate,
    db: Session = Depends(get_db)
):

    updated_task = task_service.update_existing_task(
        db, task_id, task
    )

    if not updated_task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="new_task.html",
        context={"task": updated_task}
    )


# DELETE TASK
@router.delete("/{task_id}")
def delete_task(
    request: Request,
    task_id: str,
    db: Session = Depends(get_db)
):

    deleted_task = task_service.remove_task(db, task_id)

    if not deleted_task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="delete_task.html",
        context={"task": deleted_task}
    )
