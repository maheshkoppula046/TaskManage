from datetime import datetime

from sqlalchemy import (
    Integer, String, Text, Boolean, DateTime
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class FutureNote(Base):

    __tablename__ = "future_notes"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    category: Mapped[str] = mapped_column(
        String(50),
        default="General"
    )

    is_important: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    is_archived: Mapped[bool] = mapped_column(
        Boolean,
        default=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )