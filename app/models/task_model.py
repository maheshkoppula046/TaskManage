
from sqlalchemy import String, Text, Boolean, Integer,ForeignKey,LargeBinary
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
import uuid

class Task(Base):

    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(
        String(100),
        index=True,
        default=lambda: str(uuid.uuid4()),
    )

    title: Mapped[str] = mapped_column(
        String(100),
        primary_key=True,
        unique=True,
        nullable=False
    )
    email: Mapped[str] = mapped_column(
            String(100),
            nullable=True
    )
    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    work_note: Mapped[str] = mapped_column(
        Text,
        nullable=True
    )

    completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )


