
from sqlalchemy.orm import Session

from app.models.notes_model import FutureNote
from app.schemas.notes_schema import (FutureNoteCreate,FutureNoteUpdate)


# 1. Create a note
def create_note(db: Session, data: FutureNoteCreate):

    new_note = FutureNote(**data.model_dump())

    db.add(new_note)
    db.commit()
    db.refresh(new_note)

    return new_note


# 2. Get all notes
def get_all_notes(db: Session):

    return db.query(FutureNote).all()


# 3. Get a note by ID
def get_note_by_id(db: Session, note_id: int):

    return db.query(FutureNote).filter(
        FutureNote.id == note_id
    ).first()


# 4. Update a note
def update_note(
    db: Session,
    note: FutureNote,
    data: FutureNoteUpdate
):

    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(note, key, value)

    db.commit()
    db.refresh(note)

    return note


# 5. Delete a note
def delete_note(db: Session, note_id: str):

    note = get_note_by_id(db,note_id)
    if note:
        db.delete(note)
        db.commit()

    return note
