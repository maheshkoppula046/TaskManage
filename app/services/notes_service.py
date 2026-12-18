from sqlalchemy.orm import Session

from app.repositories import notes_repository
from app.schemas.notes_schema import FutureNoteCreate,FutureNoteUpdate



def get_all_notes(db : Session):
    return notes_repository.get_all_notes(db)

def get_note(db:Session,note_id:int):
    return notes_repository.get_note_by_id(db,note_id)

def create_new_note(db:Session,data:FutureNoteCreate):
    return notes_repository.create_note(db,data)

def update_existing_note(db:Session,note_id:int,data:FutureNoteUpdate):
    return notes_repository.update_note(db,note_id,data)

def remove_note(db:Session,note_id:int):
    return notes_repository.delete_note(db,note_id)