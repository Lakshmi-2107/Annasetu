import json
import uuid
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import PersistedSession

router = APIRouter(prefix="/api/sessions", tags=["Session Storage"])


class SessionPayload(BaseModel):
    token: str
    role: str
    user: Dict[str, Any]
    theme: Optional[str] = "dark"
    language: Optional[str] = "English"


@router.post("", status_code=status.HTTP_201_CREATED)
def save_session(payload: SessionPayload, db: Session = Depends(get_db)):
    session_id = str(uuid.uuid4())
    session_row = PersistedSession(
        session_id=session_id,
        user_id=payload.user.get("id"),
        role=payload.role,
        token=payload.token,
        user_data_json=json.dumps(payload.user),
        theme=payload.theme or "dark",
        language=payload.language or "English",
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)
    return {"session_id": session_row.session_id}


@router.get("/{session_id}")
def get_session(session_id: str, db: Session = Depends(get_db)):
    session_row = db.query(PersistedSession).filter(PersistedSession.session_id == session_id).first()
    if not session_row:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "token": session_row.token,
        "role": session_row.role,
        "user": json.loads(session_row.user_data_json or "{}"),
        "theme": session_row.theme,
        "language": session_row.language,
    }


@router.delete("/{session_id}")
def delete_session(session_id: str, db: Session = Depends(get_db)):
    session_row = db.query(PersistedSession).filter(PersistedSession.session_id == session_id).first()
    if not session_row:
        raise HTTPException(status_code=404, detail="Session not found")

    db.delete(session_row)
    db.commit()
    return {"message": "Session removed"}
