

from pydantic import BaseModel, Field, ConfigDict,EmailStr


class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    email: EmailStr | None = None
    description: str | None = None
    work_note: str | None = None
    completed: bool = False




class TaskUpdate(BaseModel):
    title: str = Field(min_length=3, max_length=100)
    email: EmailStr | None = None
    description: str | None = None
    work_note: str | None = None
    completed: bool = False


class TaskResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    email: str | None = None
    description: str | None
    work_note: str | None = None
    completed: bool
