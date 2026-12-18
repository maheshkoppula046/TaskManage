
from sqlalchemy.orm import Session

from app.repositories import task_repository
from app.schemas.task_schema import TaskCreate, TaskUpdate


def get_tasks(db: Session):
    return task_repository.get_all_tasks(db)


def get_task(db: Session, task_id: str):
    return task_repository.get_task_by_id(db, task_id)


def create_new_task(db: Session, data: TaskCreate):
    return task_repository.create_task(db, data)


def update_existing_task(
    db: Session,
    task_id: str,
    data: TaskUpdate
):
    return task_repository.update_task(db, task_id, data)


def remove_task(db: Session, task_id: str):
    return task_repository.delete_task(db, task_id)
