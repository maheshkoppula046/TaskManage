
from sqlalchemy.orm import Session

from app.models.task_model import Task
from app.models.notes_model import FutureNote
from app.schemas.task_schema import TaskCreate, TaskUpdate



def get_all_tasks(db: Session):
    return db.query(Task).all()


def get_task_by_id(db: Session, task_id: str):
    return db.query(Task).filter(
        Task.id == task_id
    ).first()


def create_task(db: Session, task_data: TaskCreate):

    new_task = Task(**task_data.model_dump())

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return new_task


def update_task(
    db: Session,
    task_id: str,
    task_data: TaskUpdate
):

    task = get_task_by_id(db, task_id)

    if task:
        for key, value in task_data.model_dump().items():
            setattr(task, key, value)

        db.commit()
        db.refresh(task)

    return task


def delete_task(db: Session, task_id: str):

    task = get_task_by_id(db, task_id)

    if task:
        db.delete(task)
        db.commit()

    return task
