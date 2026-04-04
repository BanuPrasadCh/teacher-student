from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel
from typing import Optional, Dict
from datetime import datetime
import uuid, json

from ..database import get_db
from .. import models
from ..auth import get_current_user, SECRET_KEY, ALGORITHM
from jose import jwt as jose_jwt, JWTError

router = APIRouter(tags=["live"])

# ─── In-memory Room State ─────────────────────────────────────────────────────

class RoomPeer:
    def __init__(self, peer_id: str, ws: WebSocket, role: str, user_id: int, name: str):
        self.peer_id = peer_id
        self.ws = ws
        self.role = role       # "teacher" | "student"
        self.user_id = user_id
        self.name = name
        self.mic = True
        self.camera = True

class Room:
    def __init__(self, meeting_id: str, classroom_id: int, subject_id: int, subject_name: str):
        self.meeting_id = meeting_id
        self.classroom_id = classroom_id
        self.subject_id = subject_id
        self.subject_name = subject_name
        self.peers: Dict[str, RoomPeer] = {}

    async def broadcast(self, message: dict, exclude_peer_id: str = None):
        for pid, peer in list(self.peers.items()):
            if pid != exclude_peer_id:
                try:
                    await peer.ws.send_json(message)
                except Exception:
                    pass

    async def send_to(self, peer_id: str, message: dict):
        if peer_id in self.peers:
            try:
                await self.peers[peer_id].ws.send_json(message)
            except Exception:
                pass

rooms: Dict[str, Room] = {}

# ─── REST Endpoints ───────────────────────────────────────────────────────────

class StartRoomRequest(BaseModel):
    subject_id: int

@router.post("/api/live/start")
def start_live_class(
    req: StartRoomRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    subject = db.query(models.Subject).options(
        joinedload(models.Subject.classroom),
        joinedload(models.Subject.teacher)
    ).filter(models.Subject.id == req.subject_id).first()

    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    teacher = db.query(models.Teacher).filter(models.Teacher.user_id == current_user.id).first()
    if not teacher or subject.teacher_id != teacher.id:
        raise HTTPException(status_code=403, detail="You are not the teacher of this subject")

    # End any currently live class for this subject first
    existing = db.query(models.OnlineClass).filter(
        models.OnlineClass.subject_id == req.subject_id,
        models.OnlineClass.is_live == True
    ).first()
    if existing:
        existing.is_live = False
        existing_mid = existing.meeting_id
        rooms.pop(existing_mid, None)
        db.commit()

    meeting_id = str(uuid.uuid4())
    online_class = models.OnlineClass(
        subject_id=req.subject_id,
        scheduled_time=datetime.utcnow(),
        duration_minutes=60,
        meeting_id=meeting_id,
        is_live=True,
    )
    db.add(online_class)
    db.commit()

    rooms[meeting_id] = Room(
        meeting_id=meeting_id,
        classroom_id=subject.classroom_id,
        subject_id=req.subject_id,
        subject_name=subject.name,
    )

    return {
        "meeting_id": meeting_id,
        "classroom_id": subject.classroom_id,
        "subject_name": subject.name,
    }


@router.patch("/api/live/end/{meeting_id}")
def end_live_class(
    meeting_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    record = db.query(models.OnlineClass).filter(
        models.OnlineClass.meeting_id == meeting_id
    ).first()
    if record:
        record.is_live = False
        db.commit()
    rooms.pop(meeting_id, None)
    return {"message": "Class ended"}


@router.get("/api/live/active")
def get_active_classes(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Returns live classes for classes this student is enrolled in."""
    student = db.query(models.Student).filter(
        models.Student.user_id == current_user.id
    ).first()
    if not student:
        raise HTTPException(status_code=403, detail="Not a student")

    enrollments = db.query(models.Enrollment).filter(
        models.Enrollment.student_id == student.id
    ).all()
    classroom_ids = [e.classroom_id for e in enrollments]

    if not classroom_ids:
        return []

    live_classes = db.query(models.OnlineClass).options(
        joinedload(models.OnlineClass.subject).joinedload(models.Subject.teacher)
    ).join(models.Subject).filter(
        models.Subject.classroom_id.in_(classroom_ids),
        models.OnlineClass.is_live == True,
        models.OnlineClass.meeting_id.isnot(None),
    ).all()

    return [{
        "meeting_id": c.meeting_id,
        "subject_name": c.subject.name,
        "teacher_name": c.subject.teacher.name,
        "started_at": c.scheduled_time.isoformat(),
    } for c in live_classes]


# ─── WebSocket Signaling ──────────────────────────────────────────────────────

def _decode_user(token: str, db: Session) -> Optional[models.User]:
    try:
        payload = jose_jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            return None
        return db.query(models.User).filter(models.User.email == email).first()
    except JWTError:
        return None


@router.websocket("/ws/room/{meeting_id}")
async def websocket_room(
    websocket: WebSocket,
    meeting_id: str,
    token: str,
    db: Session = Depends(get_db),
):
    await websocket.accept()

    # ── Authenticate ──
    user = _decode_user(token, db)
    if not user:
        await websocket.send_json({"type": "error", "message": "Unauthorized"})
        await websocket.close(code=4001)
        return

    # ── Find or restore the Room ──
    if meeting_id not in rooms:
        record = db.query(models.OnlineClass).options(
            joinedload(models.OnlineClass.subject)
        ).filter(
            models.OnlineClass.meeting_id == meeting_id,
            models.OnlineClass.is_live == True,
        ).first()
        if not record:
            await websocket.send_json({"type": "error", "message": "Room not found or class has ended"})
            await websocket.close(code=4004)
            return
        rooms[meeting_id] = Room(
            meeting_id=meeting_id,
            classroom_id=record.subject.classroom_id,
            subject_id=record.subject.id,
            subject_name=record.subject.name,
        )

    room = rooms[meeting_id]

    # ── Determine role + validate access ──
    role = None
    display_name = user.email

    teacher = db.query(models.Teacher).filter(models.Teacher.user_id == user.id).first()
    if teacher:
        subject = db.query(models.Subject).filter(
            models.Subject.id == room.subject_id,
            models.Subject.teacher_id == teacher.id,
        ).first()
        if subject:
            role = "teacher"
            display_name = teacher.name

    if role is None:
        student = db.query(models.Student).filter(models.Student.user_id == user.id).first()
        if student:
            enrollment = db.query(models.Enrollment).filter(
                models.Enrollment.student_id == student.id,
                models.Enrollment.classroom_id == room.classroom_id,
            ).first()
            if enrollment:
                role = "student"
                display_name = student.name

    if role is None:
        await websocket.send_json({"type": "error", "message": "Access denied: not enrolled in this class"})
        await websocket.close(code=4003)
        return

    # ── Register peer ──
    peer_id = str(uuid.uuid4())
    peer = RoomPeer(peer_id=peer_id, ws=websocket, role=role, user_id=user.id, name=display_name)
    room.peers[peer_id] = peer

    # ── Send room state to joiner ──
    existing_peers = [
        {"peer_id": p.peer_id, "role": p.role, "name": p.name, "mic": p.mic, "camera": p.camera}
        for p in room.peers.values() if p.peer_id != peer_id
    ]
    await websocket.send_json({
        "type": "room_joined",
        "peer_id": peer_id,
        "role": role,
        "name": display_name,
        "subject_name": room.subject_name,
        "peers": existing_peers,
    })

    # ── Notify existing peers of this new joiner ──
    await room.broadcast(
        {"type": "peer_joined", "peer_id": peer_id, "role": role, "name": display_name},
        exclude_peer_id=peer_id,
    )

    # ── Message loop ──
    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            t = msg.get("type")

            if t == "offer":
                await room.send_to(msg["target_peer_id"], {
                    "type": "offer", "sdp": msg["sdp"], "from_peer_id": peer_id
                })
            elif t == "answer":
                await room.send_to(msg["target_peer_id"], {
                    "type": "answer", "sdp": msg["sdp"], "from_peer_id": peer_id
                })
            elif t == "ice":
                await room.send_to(msg["target_peer_id"], {
                    "type": "ice", "candidate": msg["candidate"], "from_peer_id": peer_id
                })
            elif t == "toggle_media":
                peer.mic = msg.get("mic", peer.mic)
                peer.camera = msg.get("camera", peer.camera)
                await room.broadcast({
                    "type": "peer_media",
                    "peer_id": peer_id,
                    "mic": peer.mic,
                    "camera": peer.camera,
                }, exclude_peer_id=peer_id)
            elif t == "end_class" and role == "teacher":
                await room.broadcast({"type": "class_ended"})
                record = db.query(models.OnlineClass).filter(
                    models.OnlineClass.meeting_id == meeting_id
                ).first()
                if record:
                    record.is_live = False
                    db.commit()
                rooms.pop(meeting_id, None)
                break
            elif t == "leave":
                break

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"[WS] Error in room {meeting_id}: {e}")
    finally:
        room.peers.pop(peer_id, None)
        if meeting_id in rooms:
            await room.broadcast({
                "type": "peer_left", "peer_id": peer_id, "role": role
            })
