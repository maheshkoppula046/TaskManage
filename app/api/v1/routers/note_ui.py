
from fastapi import APIRouter, Request, Depends, Form
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.db.task_session import get_db
from app.schemas.notes_schema import FutureNoteCreate
from app.services import notes_service

router = APIRouter(tags=["Note UI"])


# 1. Display all notes
@router.get("/notes")
def notes_dashboard(
    request: Request,
    db: Session = Depends(get_db)
):
    all_notes = notes_service.get_all_notes(db)

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="notes/list.html",
        context={"notes": all_notes}
    )


# 2. Display form to create a note
@router.get("/notes/create")
def create_note(request: Request):

    return request.app.state.templates.TemplateResponse(
        request=request,
        name="notes/create.html",
        context={}
    )


# 3. Create a new note
@router.post("/notes/create")
def create_note_post(
    title: str = Form(...),
    content: str = Form(...),
    category: str = Form("General"),
    is_important: bool = Form(False),
    is_archived: bool = Form(False),
    db: Session = Depends(get_db)
):

    note_data = FutureNoteCreate(
        title=title,
        content=content,
        category=category,
        is_important=is_important,
        is_archived=is_archived
    )

    notes_service.create_new_note(db, note_data)

    return RedirectResponse(
        url="/notes",
        status_code=303
    )


# 4. Display individual task
@router.get("/notes/{note_id}/details")
def note_details(request:Request,note_id:str,db:Session = Depends(get_db)):
    note = notes_service.get_note(db,note_id)
    if not note:
        return RedirectResponse("/notes",status_code=303)

    return request.app.state.templates.TemplateResponse(request=request,name="notes/details.html",context={"note":note})

@router.get("/notes/{note_id}/delete")
def get_delete_note(request:Request,note_id:str,db:Session = Depends(get_db)):
    note = notes_service.get_note(db,note_id)
    if not note:
        RedirectResponse("/notes",status_code=303)
    return request.app.state.templates.TemplateResponse(request=request,name="notes/delete.html",context={"note":note})


@router.post("/notes/{note_id}/delete")
def post_delete_note(note_id:str,db:Session=Depends(get_db)):
    notes_service.remove_note(db,note_id)
    return RedirectResponse("/notes",status_code=303)